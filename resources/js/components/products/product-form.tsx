import { useEffect, useMemo, useRef, type FormEvent } from "react";
import { Link, useForm } from "@inertiajs/react";
import { ImageIcon, Trash2Icon } from "lucide-react";
import { route } from "ziggy-js";

import { FormField, FormInput, FormSelect, FormSwitch } from "@/components/form/form-fields";
import { SubmitButton } from "@/components/form/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CATEGORY_OPTIONS } from "@/lib/orders";
import { formatCurrency, formatNumber } from "@/lib/utils";
import type { ProductCategory, ProductRow } from "@/types";

interface ProductFormProps {
  /** Omit to create a product. */
  product?: ProductRow;
  maxImageKb: number;
}

interface ProductFormData {
  sku: string;
  name: string;
  category: ProductCategory;
  price: string;
  track_stock: boolean;
  /** Opening stock: only sent when tracking starts. */
  stock: string;
  image: File | null;
  remove_image: boolean;
}

/**
 * Create and edit form. With an image the request is multipart: Inertia turns the data
 * into FormData by itself, and an update goes as POST + `_method: put` because PHP only
 * parses multipart bodies of POST requests.
 */
export function ProductForm({ product, maxImageKb }: ProductFormProps) {
  const form = useForm<ProductFormData>({
    sku: product?.sku ?? "",
    name: product?.name ?? "",
    category: product?.category ?? "makanan",
    price: product ? String(product.price) : "",
    track_stock: product ? product.stock !== null : true,
    stock: "0",
    image: null,
    remove_image: false,
  });
  const fileInput = useRef<HTMLInputElement>(null);

  const preview = useMemo(
    () => (form.data.image ? URL.createObjectURL(form.data.image) : null),
    [form.data.image],
  );
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  const shownImage = preview ?? (form.data.remove_image ? null : (product?.image_url ?? null));

  function submit(event: FormEvent) {
    event.preventDefault();
    form.transform((data) => ({ ...data, ...(product ? { _method: "put" } : {}) }));
    form.post(product ? route("products.update", product.id) : route("products.store"), {
      forceFormData: true,
    });
  }

  const price = Number(form.data.price);
  /** The saved product already tracks stock. */
  const tracked = product !== undefined && product.stock !== null;

  return (
    <Card className="max-w-2xl">
      <form onSubmit={submit}>
        <CardContent className="flex flex-col gap-4 py-2">
          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <FormInput
              label="SKU"
              name="sku"
              value={form.data.sku}
              onChange={(value) => form.setData("sku", value.toUpperCase())}
              error={form.errors.sku}
              inputProps={{ autoComplete: "off", spellCheck: false, autoFocus: !product }}
            />
            <FormInput
              label="Nama produk"
              name="name"
              value={form.data.name}
              onChange={(value) => form.setData("name", value)}
              error={form.errors.name}
              inputProps={{ autoComplete: "off" }}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              label="Kategori"
              name="category"
              value={form.data.category}
              onChange={(value) => form.setData("category", value as ProductCategory)}
              options={CATEGORY_OPTIONS}
              error={form.errors.category}
            />
            <FormInput
              label="Harga (Rp)"
              name="price"
              value={form.data.price}
              onChange={(value) => form.setData("price", value.replace(/\D/g, ""))}
              error={form.errors.price}
              description={form.data.price !== "" ? formatCurrency(price) : undefined}
              inputProps={{ inputMode: "numeric", autoComplete: "off" }}
            />
          </div>
          <FormSwitch
            label="Hitung stok"
            description={
              tracked && !form.data.track_stock
                ? "Stok yang tersisa dicatat keluar dan tidak dihitung lagi."
                : "Matikan untuk jasa atau produk yang stoknya tidak dicatat."
            }
            checked={form.data.track_stock}
            onChange={(checked) => form.setData("track_stock", checked)}
          />
          {form.data.track_stock && tracked ? (
            // Not editable here: a form opened before a sale would overwrite the sale.
            <p className="text-sm text-muted-foreground">
              Stok saat ini <span className="numeric font-medium text-foreground">{formatNumber(product?.stock ?? 0)}</span>.
              Ubah lewat <span className="font-medium text-foreground">Sesuaikan stok</span> agar
              tercatat di riwayat.
            </p>
          ) : null}
          {form.data.track_stock && !tracked ? (
            <FormInput
              label="Stok awal"
              name="stock"
              value={form.data.stock}
              onChange={(value) => form.setData("stock", value.replace(/\D/g, ""))}
              error={form.errors.stock}
              description="Berkurang otomatis saat pesanan dibuat, kembali bila pesanan dibatalkan."
              className="max-w-48"
              inputProps={{ inputMode: "numeric", autoComplete: "off" }}
            />
          ) : null}

          <FormField
            label="Gambar"
            error={form.errors.image}
            description={`JPG, PNG, atau WebP, maksimal ${maxImageKb / 1024} MB. Opsional.`}
          >
            {({ id, controlProps }) => (
              <div className="flex items-center gap-4">
                <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                  {shownImage ? (
                    <img src={shownImage} alt="" className="size-full object-cover" />
                  ) : (
                    <ImageIcon aria-hidden className="size-8 text-muted-foreground" />
                  )}
                </div>
                <div className="flex min-w-0 flex-col items-start gap-2">
                  <Input
                    {...controlProps}
                    ref={fileInput}
                    id={id}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => {
                      form.setData("image", event.target.files?.[0] ?? null);
                      form.setData("remove_image", false);
                    }}
                  />
                  {shownImage ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        form.setData("image", null);
                        form.setData("remove_image", true);
                        if (fileInput.current) fileInput.current.value = "";
                      }}
                    >
                      <Trash2Icon aria-hidden />
                      Hapus gambar
                    </Button>
                  ) : null}
                </div>
              </div>
            )}
          </FormField>
        </CardContent>
        <CardFooter className="mt-4 gap-2">
          <SubmitButton pending={form.processing}>Simpan</SubmitButton>
          <Button variant="outline" asChild>
            <Link href={route("products.index")}>Batal</Link>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
