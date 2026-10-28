import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Renders an assistant reply as Markdown (headings, lists, tables, code).
 * Safe by default: raw HTML in the reply is dropped (skipHtml), and react-markdown
 * strips dangerous URLs such as javascript:. Links open in a new tab without referrer.
 */
const components: Components = {
    a: ({ href, children }) => (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow">
            {children}
        </a>
    ),
    pre: ({ children }) => <pre dir="ltr">{children}</pre>,
    table: ({ children }) => (
        <div className="chat-table">
            <table>{children}</table>
        </div>
    ),
};

export default function ChatMarkdown({ content }: { content: string }) {
    return (
        <div dir="auto" className="chat-prose">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
                {content}
            </ReactMarkdown>
        </div>
    );
}
