import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingId } from "@/lib/markdown";

type Node = { value?: string; children?: Node[] };
const textOf = (node?: Node): string => node?.value ?? node?.children?.map(textOf).join("") ?? "";

const PLAIN = ["p", "strong", "em", "del", "a", "ul", "ol", "li", "blockquote", "code", "pre", "br", "h1", "h2", "h3", "h4", "h5", "h6"];
const bold = ({ children }: { children?: React.ReactNode }) => (
  <p>
    <strong>{children}</strong>
  </p>
);

export function PostText({ children }: { children: string }) {
  return (
    <div className="article post-text">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        allowedElements={PLAIN}
        unwrapDisallowed
        components={{
          h1: bold,
          h2: bold,
          h3: bold,
          h4: bold,
          h5: bold,
          h6: bold,
          pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
          a: ({ href, children }) => (
            <a href={href} rel="nofollow ugc noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

export function Markdown({ children }: { children: string }) {
  return (
    <div className="article">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children, node }) => <h2 id={headingId(textOf(node as Node))}>{children}</h2>,
          h2: ({ children, node }) => <h2 id={headingId(textOf(node as Node))}>{children}</h2>,
          pre: ({ children }) => <pre tabIndex={0}>{children}</pre>,
          img: ({ src, alt }) => <img src={src} alt={alt ?? ""} loading="lazy" />,
          a: ({ href, children }) =>
            href?.startsWith("http") ? (
              <a href={href} rel="noopener noreferrer">
                {children}
              </a>
            ) : (
              <a href={href}>{children}</a>
            ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
