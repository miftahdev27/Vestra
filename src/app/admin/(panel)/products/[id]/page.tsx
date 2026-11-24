import { notFound } from "next/navigation";
import { productFormData } from "@/lib/admin-data";
import { ProductForm } from "@/components/admin/ProductForm";
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const d = await productFormData(Number(id)); if (!d) notFound();
  return <ProductForm key={d.initial.id} {...d} />;
}
