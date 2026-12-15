"use client";

import type { MainCategory } from "@prisma/client";
import ImageUploadField from "./ImageUploadField";
import ContentTable from "./ContentTable";
import {
  createCategoryAction, deleteCategoryAction, setCategoryStatusAction, updateCategoryAction,
} from "./actions";

type Category = Pick<MainCategory, "id" | "name" | "imageUrl" | "imageAlt" | "description" | "sortOrder" | "isActive">;

export default function CategoryTable({ categories }: { categories: Category[] }) {
  return (
    <ContentTable
      items={categories}
      singular="category"
      plural="categories"
      idField="categoryId"
      onSave={(data) => data.get("categoryId") ? updateCategoryAction(data) : createCategoryAction(data)}
      onStatus={setCategoryStatusAction}
      onDelete={deleteCategoryAction}
      deleteMessage={(item) => `Delete “${item.name}”? This also removes its business links and related homepage and footer entries. This cannot be undone.`}
      fields={(editing) => (
        <>
          <label>Category name<input name="name" defaultValue={editing?.name} required /></label>
          <label>Sort order<input name="sortOrder" type="number" defaultValue={editing?.sortOrder ?? 0} /></label>
          {!editing && <>
            <ImageUploadField label="Category logo" />
            <label>Image alt text<input name="imageAlt" /></label>
            <label>Description<textarea name="description" rows={3} /></label>
          </>}
        </>
      )}
    />
  );
}
