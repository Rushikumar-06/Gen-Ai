import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { headingId } from "@/lib/markdown";

type Node = { value?: string; children?: Node[] };
const textOf = (node?: Node): string => node?.value ?? node?.children?.map(textOf).join("") ?? "";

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
