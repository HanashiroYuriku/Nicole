import { Head } from "@inertiajs/react";

import { ProductForm } from "@/components/products/product-form";
import { PageHeader } from "@/components/shared/page-header";
import type { PageProps } from "@/types";

export default function ProductCreate({ maxImageKb }: PageProps<{ maxImageKb: number }>) {
  return (
    <>
      <Head title="Tambah produk" />
      <PageHeader title="Tambah produk" description="Produk baru langsung tampil di kiosk." />
      <ProductForm maxImageKb={maxImageKb} />
    </>
  );
}
