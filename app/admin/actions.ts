"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidIndianPhone, normalizePhone } from "@/app/lib/phone";
import { requireAdmin } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { completeRegistrationPayment } from "@/app/lib/payments";
import { uniqueSlug } from "@/app/lib/slug";
import { optionalUploadedImage, saveUploadedImage } from "@/app/lib/uploads";

function refreshCategories() {
  revalidatePath("/admin");
  revalidatePath("/categories");
  revalidatePath("/");
}

function adminRedirect(view: string, type: "success" | "error", message: string): never {
  redirect(`/admin?view=${view}&${type}=${encodeURIComponent(message)}`);
}

export async function createCategoryAction(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const imageAlt = String(formData.get("imageAlt") || "").trim() || null;
  const description = String(formData.get("description") || "").trim() || null;
  const sortOrder = Number(formData.get("sortOrder") || 0);

  if (!name) {
    return "Category name is required";
  }

  let imageUrl: string;

  try {
    imageUrl = await saveUploadedImage(formData.get("image"), "categories");
  } catch (error) {
    return error instanceof Error ? error.message : "Image upload failed";
  }

  await prisma.mainCategory.create({
    data: {
      name,
      slug: uniqueSlug(name),
      imageUrl,
      imageAlt,
      description,
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
    },
  });

  refreshCategories();
}

export async function saveRazorpaySettingsAction(formData: FormData) {
  await requireAdmin();

  const settings = [
    ["razorpay_key_id", "Razorpay Key ID", String(formData.get("razorpay_key_id") || "").trim(), false],
    ["razorpay_key_secret", "Razorpay Key Secret", String(formData.get("razorpay_key_secret") || "").trim(), true],
    ["razorpay_webhook_secret", "Razorpay Webhook Secret", String(formData.get("razorpay_webhook_secret") || "").trim(), true],
    ["registration_fee_paise", "Registration Fee Paise", String(formData.get("registration_fee_paise") || "30000").trim(), false],
  ] as const;

  await Promise.all(
    settings.map(([key, label, value, isSecret]) =>
      prisma.siteSetting.upsert({
        where: { key },
        update: { value, label, isSecret },
        create: { key, value, label, isSecret },
      }),
    ),
  );

  revalidatePath("/admin");
  redirect("/admin?view=settings&success=Razorpay%20settings%20saved");
}

export async function updatePaymentStatusAction(formData: FormData) {
  await requireAdmin();

  const paymentId = String(formData.get("paymentId") || "");
  const status = String(formData.get("status") || "");
  const allowed = ["CREATED", "AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"];

  if (!paymentId || !allowed.includes(status)) {
    redirect("/admin?view=payments&error=Invalid%20payment%20status");
  }

  const payment = await prisma.payment.update({
    where: { id: paymentId },
    data: {
      status: status as "CREATED" | "AUTHORIZED" | "CAPTURED" | "FAILED" | "REFUNDED",
      razorpayCapturedAt: status === "CAPTURED" ? new Date() : undefined,
    },
  });

  if (status === "CAPTURED" && payment.businessId) {
    if (payment.planId) {
      await completeRegistrationPayment(payment.id);
    } else {
      await prisma.business.update({
        where: { id: payment.businessId },
        data: { status: "ACTIVE" },
      });
    }
  }

  revalidatePath("/admin");
  redirect("/admin?view=payments&success=Payment%20updated");
}

export async function createPlanAction(formData: FormData) {
  await requireAdmin();

  const name = String(formData.get("name") || "").trim();
  const durationMonths = Number(formData.get("durationMonths"));
  const priceRupees = Number(formData.get("priceRupees"));

  if (
    !name
    || !Number.isInteger(durationMonths)
    || durationMonths < 1
    || !Number.isFinite(priceRupees)
    || priceRupees < 0
  ) {
    redirect("/admin?view=plans&error=Enter%20a%20valid%20plan%20name%2C%20duration%2C%20and%20price");
  }

  await prisma.subscriptionPlan.create({
    data: {
      name,
      durationMonths,
      pricePaise: Math.round(priceRupees * 100),
    },
  });

  revalidatePath("/admin");
  redirect("/admin?view=plans&success=Plan%20created");
}

export async function assignPlanAction(formData: FormData) {
  await requireAdmin();

  const businessId = String(formData.get("businessId") || "");
  const planId = String(formData.get("planId") || "");
  const startsAtValue = String(formData.get("startsAt") || "");
  const startsAt = startsAtValue ? new Date(`${startsAtValue}T00:00:00`) : new Date();
  const plan = await prisma.subscriptionPlan.findFirst({
    where: { id: planId, isActive: true },
  });

  if (!businessId || !plan || Number.isNaN(startsAt.getTime())) {
    redirect("/admin?view=plans&error=Select%20a%20valid%20business%2C%20plan%2C%20and%20start%20date");
  }

  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: { id: true },
  });

  if (!business) {
    redirect("/admin?view=plans&error=Business%20not%20found");
  }

  const expiresAt = new Date(startsAt);
  expiresAt.setMonth(expiresAt.getMonth() + plan.durationMonths);

  await prisma.businessSubscription.create({
    data: {
      businessId,
      planId,
      startsAt,
      expiresAt,
    },
  });

  revalidatePath("/admin");
  redirect("/admin?view=plans&success=Plan%20assigned");
}

export async function updateUserAction(formData: FormData) {
  await requireAdmin();

  const userId = String(formData.get("userId") || "");
  const name = String(formData.get("name") || "").trim() || null;
  const phone = normalizePhone(String(formData.get("phone") || ""));
  const email = String(formData.get("email") || "").trim() || null;
  const isActive = String(formData.get("isActive")) === "true";

  if (!userId || !isValidIndianPhone(phone)) {
    adminRedirect("users", "error", "A valid 10-digit Indian phone number is required");
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { name, phone, email, isActive },
    });
  } catch {
    adminRedirect("users", "error", "Unable to update user. The phone number may already be in use");
  }

  revalidatePath("/admin");
  adminRedirect("users", "success", "User updated");
}

export async function deleteUserAction(formData: FormData) {
  await requireAdmin();

  const userId = String(formData.get("userId") || "");
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });

  if (!userId || !user || user.role === "ADMIN") {
    adminRedirect("users", "error", "This user cannot be deleted");
  }

  await prisma.user.delete({ where: { id: userId } });
  revalidatePath("/admin");
  adminRedirect("users", "success", "User and related businesses deleted");
}

export async function updateBusinessAction(formData: FormData) {
  await requireAdmin();

  const businessId = String(formData.get("businessId") || "");
  const name = String(formData.get("name") || "").trim();
  const phone = normalizePhone(String(formData.get("phone") || ""));
  const whatsappInput = String(formData.get("whatsapp") || "").trim();
  const whatsapp = whatsappInput ? normalizePhone(whatsappInput) : null;
  const email = String(formData.get("email") || "").trim() || null;
  const website = String(formData.get("website") || "").trim() || null;
  const address = String(formData.get("address") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const state = String(formData.get("state") || "").trim();
  const pincode = String(formData.get("pincode") || "").trim();
  const description = String(formData.get("description") || "").trim() || null;
  const status = String(formData.get("status") || "");
  const isTopListing = String(formData.get("isTopListing")) === "true";
  const removeLogo = String(formData.get("removeLogo")) === "true";
  const removeCover = String(formData.get("removeCover")) === "true";
  const allowedStatuses = ["PENDING_PAYMENT", "PENDING_REVIEW", "ACTIVE", "SUSPENDED", "REJECTED"];

  if (
    !businessId
    || !name
    || !isValidIndianPhone(phone)
    || (whatsapp && !isValidIndianPhone(whatsapp))
    || !address
    || !city
    || !state
    || !/^\d{6}$/.test(pincode)
    || !allowedStatuses.includes(status)
  ) {
    adminRedirect("businesses", "error", "Enter valid business details");
  }

  let logoUrl: string | null = null;
  let coverUrl: string | null = null;

  try {
    [logoUrl, coverUrl] = await Promise.all([
      optionalUploadedImage(formData.get("logo"), "businesses"),
      optionalUploadedImage(formData.get("cover"), "businesses"),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Image upload failed";
    adminRedirect("businesses", "error", message);
  }

  await prisma.business.update({
    where: { id: businessId },
    data: {
      name,
      phone,
      whatsapp,
      email,
      website,
      address,
      city,
      state,
      pincode,
      description,
      status: status as "PENDING_PAYMENT" | "PENDING_REVIEW" | "ACTIVE" | "SUSPENDED" | "REJECTED",
      isTopListing,
      ...(logoUrl ? { logoUrl } : removeLogo ? { logoUrl: null } : {}),
      ...(coverUrl ? { coverUrl } : removeCover ? { coverUrl: null } : {}),
    },
  });
  revalidatePath("/admin");
  revalidatePath("/listing/top-listings");
  adminRedirect("businesses", "success", "Business updated");
}

export async function deleteBusinessAction(formData: FormData) {
  await requireAdmin();
  const businessId = String(formData.get("businessId") || "");

  if (!businessId) {
    adminRedirect("businesses", "error", "Business not found");
  }

  await prisma.business.delete({ where: { id: businessId } });
  revalidatePath("/admin");
  adminRedirect("businesses", "success", "Business deleted");
}

export async function updatePlanAction(formData: FormData) {
  await requireAdmin();

  const planId = String(formData.get("planId") || "");
  const name = String(formData.get("name") || "").trim();
  const durationMonths = Number(formData.get("durationMonths"));
  const priceRupees = Number(formData.get("priceRupees"));
  const isActive = String(formData.get("isActive")) === "true";

  if (!planId || !name || !Number.isInteger(durationMonths) || durationMonths < 1 || !Number.isFinite(priceRupees) || priceRupees < 0) {
    adminRedirect("plans", "error", "Enter valid plan details");
  }

  await prisma.subscriptionPlan.update({
    where: { id: planId },
    data: { name, durationMonths, pricePaise: Math.round(priceRupees * 100), isActive },
  });
  revalidatePath("/admin");
  adminRedirect("plans", "success", "Plan updated");
}

export async function deletePlanAction(formData: FormData) {
  await requireAdmin();
  const planId = String(formData.get("planId") || "");

  if (!planId) {
    adminRedirect("plans", "error", "Plan not found");
  }

  const relatedCount = await prisma.businessSubscription.count({ where: { planId } });

  if (relatedCount > 0) {
    await prisma.subscriptionPlan.update({ where: { id: planId }, data: { isActive: false } });
    revalidatePath("/admin");
    adminRedirect("plans", "success", "Plan has subscription history, so it was deactivated");
  }

  await prisma.subscriptionPlan.delete({ where: { id: planId } });
  revalidatePath("/admin");
  adminRedirect("plans", "success", "Plan deleted");
}

export async function deleteSubscriptionAction(formData: FormData) {
  await requireAdmin();
  const subscriptionId = String(formData.get("subscriptionId") || "");

  if (!subscriptionId) {
    adminRedirect("plans", "error", "Subscription not found");
  }

  await prisma.businessSubscription.delete({ where: { id: subscriptionId } });
  revalidatePath("/admin");
  adminRedirect("plans", "success", "Subscription deleted");
}

export async function updateSubscriptionAction(formData: FormData) {
  await requireAdmin();

  const subscriptionId = String(formData.get("subscriptionId") || "");
  const planId = String(formData.get("planId") || "");
  const startsAt = new Date(`${String(formData.get("startsAt") || "")}T00:00:00`);
  const expiresAt = new Date(`${String(formData.get("expiresAt") || "")}T00:00:00`);

  if (!subscriptionId || !planId || Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
    adminRedirect("plans", "error", "Enter valid subscription dates");
  }

  await prisma.businessSubscription.update({
    where: { id: subscriptionId },
    data: { planId, startsAt, expiresAt },
  });
  revalidatePath("/admin");
  adminRedirect("plans", "success", "Subscription updated");
}

export async function updateCategoryAction(formData: FormData) {
  await requireAdmin();

  const categoryId = String(formData.get("categoryId") || "");
  const name = String(formData.get("name") || "").trim();
  const sortOrder = Number(formData.get("sortOrder") || 0);

  if (!categoryId || !name) {
    return "Category name is required";
  }

  await prisma.mainCategory.update({
    where: { id: categoryId },
    data: { name, sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0 },
  });
  refreshCategories();
}

export async function setCategoryStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("categoryId") || "");
  const status = formData.get("isActive");
  if (!/^[a-f0-9]{24}$/i.test(id) || (status !== "true" && status !== "false")) {
    adminRedirect("categories", "error", "Invalid category or status");
  }

  const result = await prisma.mainCategory.updateMany({
    where: { id },
    data: { isActive: status === "true" },
  });
  if (!result.count) adminRedirect("categories", "error", "Category not found");
  refreshCategories();
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const categoryId = String(formData.get("categoryId") || "");

  if (!categoryId) {
    adminRedirect("categories", "error", "Category not found");
  }

  await prisma.mainCategory.delete({ where: { id: categoryId } });
  refreshCategories();
}

export async function deletePaymentAction(formData: FormData) {
  await requireAdmin();
  const paymentId = String(formData.get("paymentId") || "");
  const payment = await prisma.payment.findUnique({ where: { id: paymentId }, select: { status: true } });

  if (!paymentId || !payment) {
    adminRedirect("payments", "error", "Payment not found");
  }

  if (payment.status === "CAPTURED") {
    adminRedirect("payments", "error", "Captured payments must be kept for financial history");
  }

  await prisma.payment.delete({ where: { id: paymentId } });
  revalidatePath("/admin");
  adminRedirect("payments", "success", "Payment deleted");
}

function refreshHomepage() {
  revalidatePath("/");
  revalidatePath("/admin");
}

function validId(value: string) {
  return /^[a-f0-9]{24}$/i.test(value);
}

export async function saveHomepageItemAction(formData: FormData) {
  await requireAdmin();
  const kind = formData.get("kind");
  const id = String(formData.get("id") || "");
  const title = String(formData.get("title") || "").trim();
  const mainCategoryId = String(formData.get("mainCategoryId") || "");
  const sortOrder = Number(formData.get("sortOrder") || 0);
  if (kind !== "top" && kind !== "slider" && kind !== "bottom") return "Invalid homepage section.";
  if (id && !validId(id)) return "Invalid homepage item.";
  if (!title || !validId(mainCategoryId)) return "Enter a title and select a category.";
  if (!Number.isSafeInteger(sortOrder)) return "Enter a whole number for sort order.";

  const category = await prisma.mainCategory.findUnique({
    where: { id: mainCategoryId },
    select: { slug: true },
  });
  if (!category) return "Choose an existing category.";

  const folder = { top: "homepage-top-cards", slider: "homepage-banners", bottom: "homepage-cards" }[kind];
  let imageUrl: string | null;
  try {
    imageUrl = await optionalUploadedImage(formData.get("image"), folder);
  } catch (error) {
    return error instanceof Error ? error.message : "Image upload failed.";
  }
  const fields = {
    title, mainCategoryId, sortOrder,
    imageAlt: String(formData.get("imageAlt") || "").trim() || null,
  };
  const banner = {
    eyebrow: String(formData.get("eyebrow") || "").trim() || null,
    detail: String(formData.get("detail") || "").trim() || null,
  };
  const linkUrl = `/category/${category.slug}`;

  if (id) {
    // Editing text or replacing an image must preserve the current visibility.
    const data = { ...fields, ...(imageUrl ? { imageUrl } : {}) };
    const where = { id };
    if (kind === "top") await prisma.homepageTopCard.update({ where, data });
    if (kind === "slider") await prisma.homepageBanner.update({ where, data: { ...data, ...banner } });
    if (kind === "bottom") await prisma.homepageCard.update({ where, data: { ...data, linkUrl } });
  } else {
    if (!imageUrl) return "Please select an image to upload.";
    const data = { ...fields, imageUrl };
    if (kind === "top") await prisma.homepageTopCard.create({ data });
    if (kind === "slider") await prisma.homepageBanner.create({ data: { ...data, ...banner } });
    if (kind === "bottom") await prisma.homepageCard.create({ data: { ...data, linkUrl } });
  }
  refreshHomepage();
}

export async function setHomepageStatusAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = formData.get("isActive");
  if (!validId(id) || (status !== "true" && status !== "false")) {
    adminRedirect("homepage", "error", "Invalid homepage item or status");
  }
  const change = { where: { id }, data: { isActive: status === "true" } };
  switch (formData.get("kind")) {
    case "top": await prisma.homepageTopCard.update(change); break;
    case "slider": await prisma.homepageBanner.update(change); break;
    case "bottom": await prisma.homepageCard.update(change); break;
    default: adminRedirect("homepage", "error", "Invalid homepage section");
  }
  refreshHomepage();
}

export async function deleteHomepageItemAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!validId(id)) adminRedirect("homepage", "error", "Invalid homepage item");

  const where = { id };
  switch (formData.get("kind")) {
    case "top": await prisma.homepageTopCard.delete({ where }); break;
    case "slider": await prisma.homepageBanner.delete({ where }); break;
    case "bottom": await prisma.homepageCard.delete({ where }); break;
    default: adminRedirect("homepage", "error", "Invalid homepage section");
  }
  refreshHomepage();
}

export async function addFooterPopularCategoryAction(formData: FormData) {
  await requireAdmin();

  const mainCategoryId = String(formData.get("mainCategoryId") || "");
  const sortOrder = Number(formData.get("sortOrder") || 0);
  const category = await prisma.mainCategory.findUnique({ where: { id: mainCategoryId }, select: { id: true } });

  if (!category) {
    adminRedirect("pages", "error", "Select a valid popular category");
  }

  try {
    await prisma.footerPopularCategory.create({
      data: {
        mainCategoryId: category.id,
        sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
      },
    });
  } catch {
    adminRedirect("pages", "error", "This category is already in the footer");
  }

  revalidatePath("/");
  adminRedirect("pages", "success", "Popular category added");
}

export async function updateFooterPopularCategoryAction(formData: FormData) {
  await requireAdmin();

  const entryId = String(formData.get("entryId") || "");
  const sortOrder = Number(formData.get("sortOrder") || 0);
  const isActive = String(formData.get("isActive")) === "true";

  if (!entryId) {
    adminRedirect("pages", "error", "Popular category not found");
  }

  await prisma.footerPopularCategory.update({
    where: { id: entryId },
    data: {
      sortOrder: Number.isFinite(sortOrder) ? sortOrder : 0,
      isActive,
    },
  });

  revalidatePath("/");
  adminRedirect("pages", "success", "Popular category updated");
}

export async function deleteFooterPopularCategoryAction(formData: FormData) {
  await requireAdmin();
  const entryId = String(formData.get("entryId") || "");

  if (!entryId) {
    adminRedirect("pages", "error", "Popular category not found");
  }

  await prisma.footerPopularCategory.delete({ where: { id: entryId } });
  revalidatePath("/");
  adminRedirect("pages", "success", "Popular category removed");
}

export async function saveContentPagesAction(formData: FormData) {
  await requireAdmin();

  const values = [
    ["about_title", "About page title", String(formData.get("about_title") || "").trim(), false],
    ["about_body", "About page content", String(formData.get("about_body") || "").trim(), false],
    ["contact_title", "Contact page title", String(formData.get("contact_title") || "").trim(), false],
    ["contact_body", "Contact page content", String(formData.get("contact_body") || "").trim(), false],
    ["contact_phone", "Contact phone", String(formData.get("contact_phone") || "").trim(), false],
    ["contact_email", "Contact email", String(formData.get("contact_email") || "").trim(), false],
    ["contact_address", "Contact address", String(formData.get("contact_address") || "").trim(), false],
    ["contact_map_location", "Office map location", String(formData.get("contact_map_location") || "").trim(), false],
  ] as const;

  await Promise.all(
    values.map(([key, label, value, isSecret]) =>
      prisma.siteSetting.upsert({
        where: { key },
        update: { value, label, isSecret },
        create: { key, value, label, isSecret },
      }),
    ),
  );

  revalidatePath("/about");
  revalidatePath("/contact-us");
  adminRedirect("pages", "success", "About and contact pages saved");
}
