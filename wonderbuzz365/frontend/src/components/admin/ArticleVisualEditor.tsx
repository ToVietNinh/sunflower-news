"use client";

import { Node } from "@tiptap/core";
import Image from "@tiptap/extension-image";
import { TableKit } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlignCenter, AlignLeft, AlignRight, Bold, Heading2, Heading3, Image as ImageIcon,
  Italic, Link2, List, ListOrdered, Pilcrow, Quote, Redo2, Strikethrough, Table2,
  Underline, Undo2,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const Figure = Node.create({
  name: "figure",
  group: "block",
  content: "image figcaption?",
  isolating: true,
  parseHTML: () => [{ tag: "figure" }],
  renderHTML: () => ["figure", 0],
});

const Figcaption = Node.create({
  name: "figcaption",
  content: "inline*",
  parseHTML: () => [{ tag: "figcaption" }],
  renderHTML: () => ["figcaption", 0],
});

const visualTags = new Set([
  "a", "b", "blockquote", "br", "code", "col", "colgroup", "del", "em",
  "figcaption", "figure", "h1", "h2", "h3", "h4", "h5", "h6", "hr",
  "i", "img", "li", "ol", "p", "pre", "s", "strike", "strong",
  "table", "tbody", "td", "th", "tr", "u", "ul",
]);

export function supportsVisualEditing(html: string) {
  for (const tag of html.matchAll(/<\/?([a-z][a-z0-9]*)\b/gi)) {
    if (!visualTags.has(tag[1].toLowerCase())) return false;
  }
  // Complex figures and tables can include structure the visual editor cannot round-trip.
  return !/<figure\b[^>]*>\s*(?!\s*<img\b)|<ol\b[^>]*\breversed\b/i.test(html);
}

export function safeWebURL(value: string, allowEmail = false) {
  const url = value.trim();
  if (!url || /[\\\s]/.test(url) || url.startsWith("//")) return false;
  if (url.startsWith("/") || url.startsWith("./") || url.startsWith("../") || url.startsWith("#")) return true;
  if (allowEmail && /^mailto:[^@]+@[^@]+$/i.test(url)) return true;
  try {
    const parsed = new URL(url);
    return (parsed.protocol === "https:" || parsed.protocol === "http:") && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3, 4, 5, 6] },
    link: { openOnClick: false, isAllowedUri: (url) => safeWebURL(url, true) },
  }),
  Image,
  Figure,
  Figcaption,
  TableKit,
  TextAlign.configure({ types: ["paragraph", "heading"] }),
  Placeholder.configure({ placeholder: ({ node }) => node.type.name === "figcaption" ? "Add a caption…" : "Start writing your article…" }),
];

function Tool({ label, pressed, disabled, action, children }: {
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  action: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={action}
      className={`grid size-8 cursor-pointer place-items-center rounded-sm border disabled:opacity-40 ${pressed ? "border-[#504bdc]/30 bg-[#504bdc]/10 text-[#504bdc]" : "border-transparent hover:bg-[#eeeef6]"}`}
    >
      {children}
    </button>
  );
}

interface ArticleVisualEditorProps {
  value: string;
  onChange: (html: string) => void;
  uploadImage: (file: File) => Promise<string | null>;
}

const fieldClass = "h-9 min-w-0 w-full rounded-sm border border-[#d8d8d8] bg-white px-2 text-sm";

export function ArticleVisualEditor({ value, onChange, uploadImage }: ArticleVisualEditorProps) {
  const [panel, setPanel] = useState<"link" | "image" | null>(null);
  const [url, setUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value,
    editorProps: {
      attributes: {
        "aria-label": "Article body",
        "aria-multiline": "true",
        role: "textbox",
        class: "article-prose editorial-writing-surface min-h-[420px] px-5 py-6 outline-none sm:px-8",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
  });

  useEffect(() => {
    if (editor && editor.getHTML() !== value && !(editor.isEmpty && !value)) {
      editor.chain().setMeta("addToHistory", false).setContent(value, { emitUpdate: false }).run();
    }
  }, [editor, value]);

  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold"),
      italic: editor?.isActive("italic"),
      underline: editor?.isActive("underline"),
      strike: editor?.isActive("strike"),
      paragraph: editor?.isActive("paragraph"),
      heading2: editor?.isActive("heading", { level: 2 }),
      heading3: editor?.isActive("heading", { level: 3 }),
      bullets: editor?.isActive("bulletList"),
      numbered: editor?.isActive("orderedList"),
      quote: editor?.isActive("blockquote"),
      left: editor?.isActive({ textAlign: "left" }),
      center: editor?.isActive({ textAlign: "center" }),
      right: editor?.isActive({ textAlign: "right" }),
      link: editor?.isActive("link"),
      table: editor?.isActive("table"),
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
    }),
  });

  if (!editor || !active) return <p className="p-5 text-sm text-muted" role="status">Loading editor…</p>;
  const run = () => editor.chain().focus();

  function openPanel(kind: "link" | "image") {
    setPanel(kind);
    setError("");
    setAlt("");
    setUrl(kind === "link" ? editor?.getAttributes("link").href ?? "" : "");
  }

  function applyPanel() {
    if (!editor || !panel) return;
    const href = url.trim();
    if (!safeWebURL(href, panel === "link")) {
      setError("Enter an HTTP or HTTPS address, or a path on this website.");
      return;
    }
    if (panel === "link") {
      const chain = run().extendMarkRange("link");
      if (editor.state.selection.empty && !editor.isActive("link")) {
        chain.insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
      } else {
        chain.setLink({ href }).run();
      }
    } else {
      run().insertContent({
        type: "figure",
        content: [{ type: "image", attrs: { src: href, alt: alt.trim() } }, { type: "figcaption" }],
      }).run();
    }
    setPanel(null);
  }

  return (
    <>
      <div aria-label="Text formatting" role="group" className="flex flex-wrap items-center gap-1 border-b border-hairline bg-[#fafafa] px-3 py-2">
        <Tool label="Undo" disabled={!active.undo} action={() => run().undo().run()}><Undo2 size={16} /></Tool>
        <Tool label="Redo" disabled={!active.redo} action={() => run().redo().run()}><Redo2 size={16} /></Tool>
        <span className="mx-1 h-5 border-l border-hairline" aria-hidden="true" />
        <Tool label="Bold" pressed={active.bold} action={() => run().toggleBold().run()}><Bold size={16} /></Tool>
        <Tool label="Italic" pressed={active.italic} action={() => run().toggleItalic().run()}><Italic size={16} /></Tool>
        <Tool label="Underline" pressed={active.underline} action={() => run().toggleUnderline().run()}><Underline size={16} /></Tool>
        <Tool label="Strikethrough" pressed={active.strike} action={() => run().toggleStrike().run()}><Strikethrough size={16} /></Tool>
        <span className="mx-1 h-5 border-l border-hairline" aria-hidden="true" />
        <Tool label="Body text" pressed={active.paragraph} action={() => run().setParagraph().run()}><Pilcrow size={16} /></Tool>
        <Tool label="Heading 2" pressed={active.heading2} action={() => run().toggleHeading({ level: 2 }).run()}><Heading2 size={16} /></Tool>
        <Tool label="Heading 3" pressed={active.heading3} action={() => run().toggleHeading({ level: 3 }).run()}><Heading3 size={16} /></Tool>
        <Tool label="Align left" pressed={active.left} action={() => run().setTextAlign("left").run()}><AlignLeft size={16} /></Tool>
        <Tool label="Align center" pressed={active.center} action={() => run().setTextAlign("center").run()}><AlignCenter size={16} /></Tool>
        <Tool label="Align right" pressed={active.right} action={() => run().setTextAlign("right").run()}><AlignRight size={16} /></Tool>
        <span className="mx-1 h-5 border-l border-hairline" aria-hidden="true" />
        <Tool label="Bulleted list" pressed={active.bullets} action={() => run().toggleBulletList().run()}><List size={16} /></Tool>
        <Tool label="Numbered list" pressed={active.numbered} action={() => run().toggleOrderedList().run()}><ListOrdered size={16} /></Tool>
        <Tool label="Quote" pressed={active.quote} action={() => run().toggleBlockquote().run()}><Quote size={16} /></Tool>
        <Tool label="Insert link" pressed={active.link} disabled={uploading} action={() => openPanel("link")}><Link2 size={16} /></Tool>
        <Tool label="Insert image" disabled={uploading} action={() => openPanel("image")}><ImageIcon size={16} /></Tool>
        <Tool label="Insert table" disabled={active.table} action={() => run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={16} /></Tool>
      </div>
      {active.table && (
        <div className="flex flex-wrap gap-x-4 gap-y-2 border-b border-hairline px-4 py-2 text-xs">
          <button type="button" onClick={() => run().addRowAfter().run()} className="cursor-pointer hover:underline">Add row</button>
          <button type="button" onClick={() => run().addColumnAfter().run()} className="cursor-pointer hover:underline">Add column</button>
          <button type="button" onClick={() => run().deleteTable().run()} className="cursor-pointer text-red-700 hover:underline">Delete table</button>
        </div>
      )}
      {panel && (
        <div
          className="space-y-3 border-b border-hairline bg-[#fafafa] px-4 py-3"
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.target instanceof HTMLInputElement && event.target.type !== "file") {
              event.preventDefault();
              if (!uploading) applyPanel();
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              <span>{panel === "link" ? "Link address" : "Image address"}</span>
              <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://…" className={fieldClass} />
            </label>
            {panel === "image" && (
              <label className="space-y-1 text-xs font-semibold">
                <span>Image description</span>
                <input value={alt} onChange={(event) => setAlt(event.target.value)} className={fieldClass} />
              </label>
            )}
          </div>
          {panel === "image" && (
            <label className="block space-y-1 text-xs font-semibold">
              <span>{uploading ? "Uploading image…" : "Or upload an image"}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                disabled={uploading}
                className="block max-w-full text-xs"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setUploading(true);
                  setError("");
                  try {
                    const uploaded = await uploadImage(file);
                    if (uploaded) setUrl(uploaded);
                    else setError("Could not upload the image.");
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
          )}
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <button type="button" disabled={uploading} onClick={applyPanel} className="rounded-sm bg-[#504bdc] px-3 py-2 text-white disabled:opacity-50">{panel === "link" ? "Apply link" : "Insert image"}</button>
            {panel === "link" && active.link && (
              <button type="button" onClick={() => { run().extendMarkRange("link").unsetLink().run(); setPanel(null); }}>Remove link</button>
            )}
            <button type="button" disabled={uploading} onClick={() => { setPanel(null); editor.commands.focus(); }}>Cancel</button>
          </div>
        </div>
      )}
      <EditorContent editor={editor} />
    </>
  );
}
