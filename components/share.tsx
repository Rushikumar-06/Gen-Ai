import { CopyButton } from "./copy-button";

export function Share({ url, title }: { url: string; title: string }) {
  return (
    <div>
      <h2 className="heading mb-3 text-lg">Share</h2>
      <div className="flex flex-wrap gap-2">
        <CopyButton text={url}>Copy link</CopyButton>
        <a
          className="button-quiet px-4"
          href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          WhatsApp
        </a>
        <a
          className="button-quiet px-4"
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          LinkedIn
        </a>
      </div>
    </div>
  );
}
