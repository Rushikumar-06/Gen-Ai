"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Icon } from "./icon";

export type PickedImage = { url: string; name: string; width: number; height: number };

const FAILED = "The upload didn’t go through. Try again.";

async function upload(file: File): Promise<PickedImage | { error: string }> {
  if (file.size > 2 * 1024 * 1024) return { error: "Choose an image under 2 MB." };
  const body = new FormData();
  body.set("file", file);
  return fetch("/api/upload", { method: "POST", body })
    .then((response) => response.json())
    .catch(() => ({ error: FAILED }));
}

export function FileButton({
  className,
  label = "Upload an image",
  onDone,
  ...props
}: {
  className: string;
  label?: React.ReactNode;
  onDone: (image: PickedImage) => void;
} & Pick<React.ComponentProps<"input">, "id" | "aria-describedby">) {
  const [uploading, setUploading] = useState(false);
  return (
    <label
      className={`${className} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent`}
    >
      <input
        {...props}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={uploading}
        className="sr-only"
        onChange={async ({ target }) => {
          const file = target.files?.[0];
          if (!file) return;
          setUploading(true);
          const result = await upload(file);
          setUploading(false);
          target.value = "";
          if ("url" in result) onDone(result);
          else toast.error(result.error || FAILED);
        }}
      />
      <Icon name="plus" />
      <span aria-live="polite">{uploading ? "Uploading" : label}</span>
    </label>
  );
}

export function UploadButton() {
  const router = useRouter();
  return (
    <FileButton
      className="button"
      onDone={() => {
        toast.success("Image uploaded");
        router.refresh();
      }}
    />
  );
}

export function ImagePicker({
  className = "button-quiet",
  children,
  onPick,
  ...props
}: {
  className?: string;
  children: React.ReactNode;
  onPick: (image: PickedImage) => void;
} & Pick<React.ComponentProps<"button">, "id" | "aria-describedby">) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [images, setImages] = useState<PickedImage[] | null>([]);
  const [loading, setLoading] = useState(false);

  const open = async () => {
    dialog.current?.showModal();
    setLoading(true);
    const result = await fetch("/api/upload")
      .then((response) => (response.ok ? response.json() : null))
      .catch(() => null);
    setImages(result);
    setLoading(false);
  };
  const pick = (image: PickedImage) => {
    dialog.current?.close();
    onPick(image);
  };

  return (
    <>
      <button type="button" className={className} onClick={open} {...props}>
        {children}
      </button>
      <dialog
        ref={dialog}
        className="finder"
        aria-label="Choose an image"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex items-center justify-between gap-4 border-b p-3 pl-5">
          <h2 className="heading text-xl">Choose an image</h2>
          <button type="button" className="icon-button" onClick={() => dialog.current?.close()}>
            <Icon name="close" />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <div className="grid gap-5 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <FileButton className="button" onDone={pick} />
            <p className="text-muted">JPG, PNG or WebP, up to 2 MB.</p>
          </div>
          {loading && <p className="text-muted">Loading your images</p>}
          {!loading && !images && <p>Your images didn’t load. Close this and try again.</p>}
          {!loading && images?.length === 0 && <p className="text-muted">Nothing has been uploaded yet.</p>}
          {!loading && images && images.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((image) => (
                <li key={image.url}>
                  <button
                    type="button"
                    className="block w-full rounded-lg text-left hover:bg-sunken"
                    onClick={() => pick(image)}
                  >
                    <span className="relative block aspect-3/2 overflow-hidden rounded-lg bg-sunken">
                      <Image src={image.url} alt="" fill sizes="12rem" className="object-contain" />
                    </span>
                    <span className="block truncate px-1 py-1.5 text-[0.9375rem]">{image.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  );
}
