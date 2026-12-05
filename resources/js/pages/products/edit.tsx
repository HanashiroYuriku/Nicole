import { Head } from "@inertiajs/react";

import { ProductForm } from "@/components/products/product-form";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { PageProps, ProductRow } from "@/types";

export default function ProductEdit({
  product,
  maxImageKb,
}: PageProps<{ product: ProductRow; maxImageKb: number }>) {
  return (
    <>
      <Head title={`Ubah ${product.name}`} />
      <PageHeader
        title="Ubah produk"
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={product.is_active ? "secondary" : "destructive"}>
              {product.is_active ? "Tampil di kiosk" : "Disembunyikan"}
            </Badge>
            Diubah {formatDateTime(product.updated_at)}. Pesanan lama tetap memakai nama dan
            harga saat dipesan.
          </span>
        }
      />
      <ProductForm product={product} maxImageKb={maxImageKb} />
    </>
  );
}
