# syntax=docker/dockerfile:1

FROM golang:1.21-alpine AS builder
WORKDIR /src

RUN apk add --no-cache git ca-certificates

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /bin/sunflower-api ./cmd/api \
  && CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /bin/sunflower-seed ./cmd/seed

FROM alpine:3.20 AS runner
WORKDIR /app

RUN apk add --no-cache ca-certificates tzdata wget \
  && addgroup -S appgroup && adduser -S appuser -G appgroup \
  && mkdir -p /app/uploads && chown -R appuser:appgroup /app

COPY --from=builder /bin/sunflower-api /app/sunflower-api
COPY --from=builder /bin/sunflower-seed /app/sunflower-seed

USER appuser

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1

ENTRYPOINT ["/app/sunflower-api"]
