"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import ActionForm from "@/app/components/ActionForm";
import styles from "./ContentTable.module.css";

type Row = {
  id: string;
  name: string;
  imageUrl: string;
  imageAlt: string | null;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
};

type Props<T extends Row> = {
  items: T[];
  singular: string;
  plural: string;
  idField: string;
  kind?: string;
  fields: (item: T | null) => ReactNode;
  onSave: (data: FormData) => Promise<string | void>;
  onStatus: (data: FormData) => Promise<void>;
  onDelete: (data: FormData) => Promise<void>;
  deleteMessage: (item: T) => string;
};

export default function ContentTable<T extends Row>({
  items, singular, plural, idField, kind, fields, onSave, onStatus, onDelete, deleteMessage,
}: Props<T>) {
  const heading = singular.charAt(0).toUpperCase() + singular.slice(1);
  const actionFields = (id: string) => (
    <>
      <input type="hidden" name={idField} value={id} />
      {kind && <input type="hidden" name="kind" value={kind} />}
    </>
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<T | null>();
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const active = items.filter((item) => item.isActive).length;
  const search = query.trim().toLowerCase();
  const rows = items.filter((item) =>
    (filter === "all" || item.isActive === (filter === "active")) &&
    (item.name.toLowerCase().includes(search) || item.description?.toLowerCase().includes(search))
  );

  useEffect(() => {
    if (editing !== undefined) dialog.current?.showModal();
  }, [editing]);

  async function save(data: FormData) {
    const message = await onSave(data);
    if (message) {
      setError(message);
      return;
    }
    dialog.current?.close();
    if (!editing) {
      setQuery("");
      setFilter("all");
    }
  }

  return (
    <section className={`admin-white-panel ${styles.panel}`} aria-label={`Manage ${plural}`}>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <i className="fas fa-search" aria-hidden="true" />
          <input type="search" aria-label={`Search ${plural}`} placeholder={`Search ${plural}`}
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select aria-label={`Filter ${plural} by status`} value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All ({items.length})</option>
          <option value="active">Active ({active})</option>
          <option value="inactive">Inactive ({items.length - active})</option>
        </select>
        <button className="primary-button" type="button" onClick={() => setEditing(null)}>
          <i className="fas fa-plus" aria-hidden="true" /> Add {singular}
        </button>
      </div>
      <table className={styles.table} aria-label={plural.charAt(0).toUpperCase() + plural.slice(1)}>
        <thead>
          <tr><th>{heading}</th><th>Sort order</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <tr key={item.id}>
              <td>
                <div className={styles.identity}>
                  <img loading="lazy" width="48" height="48" src={item.imageUrl} alt={item.imageAlt || item.name} />
                  <div>
                    <strong>{item.name}</strong>
                    {item.description && <small>{item.description}</small>}
                  </div>
                </div>
              </td>
              <td className={styles.order}><span>Sort order </span>{item.sortOrder}</td>
              <td>
                <ActionForm action={onStatus}>
                  {actionFields(item.id)}
                  <input type="hidden" name="isActive" value={String(!item.isActive)} />
                  <button type="submit" className={styles.status} role="switch" aria-checked={item.isActive}
                    aria-label={`${item.name} active`} title={`${item.isActive ? "Deactivate" : "Activate"} ${singular}`}>
                    <span aria-hidden="true" />
                    {item.isActive ? "Active" : "Inactive"}
                  </button>
                </ActionForm>
              </td>
              <td>
                <div className={styles.actions}>
                  <button type="button" onClick={() => setEditing(item)} aria-label={`Edit ${item.name}`}>Edit</button>
                  <ActionForm action={onDelete}>
                    {actionFields(item.id)}
                    <button type="submit" aria-label={`Delete ${item.name}`}
                      data-confirm-message={deleteMessage(item)}>
                      Delete
                    </button>
                  </ActionForm>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="empty-state">{items.length ? `No ${plural} match your filters.` : `Add your first ${singular} to get started.`}</p>}

      {editing !== undefined && <dialog ref={dialog} onClose={() => { setEditing(undefined); setError(""); }} className={styles.editor} aria-labelledby="content-heading">
        <h2 id="content-heading">{editing ? "Edit" : "Add"} {singular}</h2>
        <ActionForm action={save} className="stack-form">
          {actionFields(editing?.id ?? "")}
          {fields(editing)}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className={styles.footer}>
            <button type="button" className="secondary-button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="primary-button">{editing ? "Save changes" : `Add ${singular}`}</button>
          </div>
        </ActionForm>
      </dialog>}
    </section>
  );
}
