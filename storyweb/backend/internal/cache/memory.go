package cache

import (
	"strings"
	"sync"
	"time"
)

type entry struct {
	value     any
	expiresAt time.Time
}

// MemoryCache is a lightweight thread-safe TTL cache for hot read endpoints (Homepage, Trending, Categories).
type MemoryCache struct {
	mu    sync.RWMutex
	items map[string]entry
}

func NewMemoryCache() *MemoryCache {
	return &MemoryCache{items: make(map[string]entry)}
}

func (c *MemoryCache) Get(key string) (any, bool) {
	c.mu.RLock()
	it, ok := c.items[key]
	c.mu.RUnlock()
	if !ok {
		return nil, false
	}
	if time.Now().After(it.expiresAt) {
		c.mu.Lock()
		if current, exists := c.items[key]; exists && time.Now().After(current.expiresAt) {
			delete(c.items, key)
		}
		c.mu.Unlock()
		return nil, false
	}
	return it.value, true
}

func (c *MemoryCache) Set(key string, val any, ttl time.Duration) {
	c.mu.Lock()
	c.items[key] = entry{value: val, expiresAt: time.Now().Add(ttl)}
	c.mu.Unlock()
}

func (c *MemoryCache) InvalidatePrefix(prefix string) {
	c.mu.Lock()
	for k := range c.items {
		if strings.HasPrefix(k, prefix) {
			delete(c.items, k)
		}
	}
	c.mu.Unlock()
}

func (c *MemoryCache) Clear() {
	c.mu.Lock()
	c.items = make(map[string]entry)
	c.mu.Unlock()
}

// ViewBuffer coalesces article view increments in memory and flushes them in batches to MySQL.
type ViewBuffer struct {
	mu     sync.Mutex
	counts map[uint64]uint64
}

func NewViewBuffer() *ViewBuffer {
	return &ViewBuffer{counts: make(map[uint64]uint64)}
}

func (b *ViewBuffer) Inc(postID uint64) {
	b.mu.Lock()
	b.counts[postID]++
	b.mu.Unlock()
}

func (b *ViewBuffer) Drain() map[uint64]uint64 {
	b.mu.Lock()
	defer b.mu.Unlock()
	if len(b.counts) == 0 {
		return nil
	}
	out := b.counts
	b.counts = make(map[uint64]uint64)
	return out
}

func (b *ViewBuffer) Restore(counts map[uint64]uint64) {
	b.mu.Lock()
	defer b.mu.Unlock()
	for id, count := range counts {
		b.counts[id] += count
	}
}
