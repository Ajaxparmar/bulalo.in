"use client";

import { useState } from "react";
import ContentTable from "./ContentTable";
import ImageUploadField from "./ImageUploadField";
import { deleteHomepageItemAction, saveHomepageItemAction, setHomepageStatusAction } from "./actions";
import styles from "./ContentTable.module.css";

const sections = [
  { kind: "top", title: "Top cards", singular: "top card" },
  { kind: "slider", title: "Slider images", singular: "slider image" },
  { kind: "bottom", title: "Bottom cards", singular: "bottom card" },
] as const;

type Item = {
  id: string;
  title: string;
  imageUrl: string;
  imageAlt: string | null;
  mainCategoryId: string | null;
  isActive: boolean;
  sortOrder: number;
  eyebrow?: string | null;
  detail?: string | null;
};

type Props = {
  categories: { id: string; name: string }[];
  top: Item[];
  slider: Item[];
  bottom: Item[];
};

export default function HomepageTable(props: Props) {
  const [section, setSection] = useState<(typeof sections)[number]>(sections[0]);
  const { kind, singular, title } = section;
  const names = new Map(props.categories.map(({ id, name }) => [id, name]));
  const rows = props[kind].map((item) => ({
    ...item,
    name: item.title,
    description: names.get(item.mainCategoryId ?? "") ?? "No linked category",
  }));

  return (
    <div className={styles.homepage}>
      <div className={styles.sections} role="group" aria-label="Homepage sections">
        {sections.map((option) => (
          <button key={option.kind} type="button" aria-pressed={kind === option.kind}
            onClick={() => setSection(option)}>
            {option.title} <span>{props[option.kind].length}</span>
          </button>
        ))}
      </div>
      <p className={styles.hint}>
        {kind === "top" && "The first three active cards appear at the top of the homepage."}
        {kind === "slider" && "Active images appear in the homepage slider in sort order."}
        {kind === "bottom" && "Active cards link to their categories below the homepage listings."}
        {!rows.some((row) => row.isActive) && " Default content is currently shown."}
      </p>
      <ContentTable
        key={kind}
        items={rows}
        singular={singular}
        plural={title.toLowerCase()}
        kind={kind}
        idField="id"
        onSave={saveHomepageItemAction}
        onStatus={setHomepageStatusAction}
        onDelete={deleteHomepageItemAction}
        deleteMessage={(item) => `Delete the ${singular} “${item.title}”? This cannot be undone.`}
        fields={(item) => (
          <>
            {kind === "slider" && <label>Small heading<input name="eyebrow" defaultValue={item?.eyebrow ?? ""} /></label>}
            <label>Title<input name="title" defaultValue={item?.title} required /></label>
            {kind === "slider" && <label>Supporting text<input name="detail" defaultValue={item?.detail ?? ""} /></label>}
            <label>
              Category
              <select name="mainCategoryId" defaultValue={item?.mainCategoryId ?? ""} required>
                <option value="">Select category</option>
                {props.categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>Sort order<input name="sortOrder" type="number" defaultValue={item?.sortOrder ?? 0} /></label>
            <ImageUploadField label={item ? "Replace image" : "Upload image"} required={!item} currentImageUrl={item?.imageUrl} />
            <label>Image alt text<input name="imageAlt" defaultValue={item?.imageAlt ?? ""} /></label>
          </>
        )}
      />
    </div>
  );
}
