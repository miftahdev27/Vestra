import { productFormData } from "@/lib/admin-data";
import { ProductForm } from "@/components/admin/ProductForm";
export default async function NewProduct() { const d = (await productFormData())!; return <ProductForm {...d} />; }
