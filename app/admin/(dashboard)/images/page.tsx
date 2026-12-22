import type { Metadata } from "next";
import Image from "next/image";
import { deleteImage } from "@/app/admin/manage-actions";
import { ActionButton } from "@/components/action-button";
import { AdminTitle } from "@/components/admin-ui";
import { CopyButton } from "@/components/copy-button";
import { UploadButton } from "@/components/image-picker";
import { Empty, pageNumber, Pagination } from "@/components/ui";
import { isSuper } from "@/lib/access";
import { ADMIN_PAGE_SIZE, adminPage, requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatDate } from "@/lib/rules";

export const metadata: Metadata = { title: "Images" };

export default async function ImagesPage({ searchParams }: PageProps<"/admin/images">) {
  const all = isSuper(await requireAdmin());
  const page = pageNumber((await searchParams).page);
  const [images, total] = await Promise.all([
    prisma.image.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], include: { uploadedBy: { select: { name: true, role: true } } }, ...adminPage(page) }),
    prisma.image.count(),
  ]);
  return (
    <>
      <AdminTitle title="Images" note="Everything uploaded for the site. JPG, PNG or WebP, up to 2 MB.">
        <UploadButton />
      </AdminTitle>
      {images.length === 0 && <Empty icon="image">No images yet. Upload one here, or while writing.</Empty>}
      <ul className="grid gap-x-6 gap-y-9 min-[28rem]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {images.map((image) => (
          <li key={image.id} className="min-w-0">
            <span className="relative block aspect-3/2 overflow-hidden rounded-[0.875rem] bg-sunken">
              <Image src={image.url} alt="" fill sizes="(min-width: 1024px) 22rem, 45vw" className="object-contain" />
            </span>
            <h2 className="mt-2 truncate font-semibold">{image.name}</h2>
            <p className="text-[0.9375rem] text-muted">
              {image.width} by {image.height}, {formatDate(image.createdAt)}
              {image.uploadedBy?.role === "STUDENT" && `, sent by ${image.uploadedBy.name}`}
            </p>
            <div className="flex gap-x-5">
              <CopyButton text={image.url} className="text-button">
                Copy link
              </CopyButton>
              {all && (
                <ActionButton
                  action={deleteImage.bind(null, image.id)}
                  question={`Delete “${image.name}”? This can’t be undone.`}
                  done="Image deleted"
                  className="text-button text-danger"
                >
                  Delete<span className="sr-only"> {image.name}</span>
                </ActionButton>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Pagination path="/admin/images" params={{}} page={page} total={total} size={ADMIN_PAGE_SIZE} />
    </>
  );
}
