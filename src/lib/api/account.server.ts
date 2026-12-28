import { createServerFn } from "@tanstack/react-start";
import { serverApiFetch } from "./client.server";

export interface StoreCustomer {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export const registerCustomerFn = createServerFn({ method: "POST" })
  .inputValidator((data: { name: string; email: string; phone: string; password: string }) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ customer: StoreCustomer }>("/api/v1/store/auth/register", {
      method: "POST",
      body: data,
    });
  });

export const loginCustomerFn = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ customer: StoreCustomer }>("/api/v1/store/auth/login", {
      method: "POST",
      body: data,
    });
  });

  export const googleLoginCustomerFn = createServerFn({ method: "POST" })
  .inputValidator((data: { credential: string }) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ customer: StoreCustomer }>("/api/v1/store/auth/google", {
      method: "POST",
      body: data,
    });
  });
  
export const logoutCustomerFn = createServerFn({ method: "POST" }).handler(async () => {
  return serverApiFetch<{ ok: boolean }>("/api/v1/store/auth/logout", { method: "POST" });
});

export const getCustomerMeFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<{ customer: StoreCustomer }>("/api/v1/store/auth/me");
});

export const mergeWishlistFn = createServerFn({ method: "POST" })
  .inputValidator((ids: string[]) => ids)
  .handler(async ({ data: ids }) => {
    return serverApiFetch<{ ids: string[] }>("/api/v1/store/account/wishlist/merge", {
      method: "POST",
      body: { ids },
    });
  });

export const getWishlistFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<{ ids: string[] }>("/api/v1/store/account/wishlist");
});

export const addWishlistItemFn = createServerFn({ method: "POST" })
  .inputValidator((productId: string) => productId)
  .handler(async ({ data: productId }) => {
    return serverApiFetch<{ ok: boolean }>(`/api/v1/store/account/wishlist/${encodeURIComponent(productId)}`, {
      method: "POST",
    });
  });

export const removeWishlistItemFn = createServerFn({ method: "POST" })
  .inputValidator((productId: string) => productId)
  .handler(async ({ data: productId }) => {
    return serverApiFetch<{ ok: boolean }>(`/api/v1/store/account/wishlist/${encodeURIComponent(productId)}`, {
      method: "DELETE",
    });
  });

export interface StoreAddress {
  id: string;
  customerId: string;
  label: string;
  name: string;
  phone: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface AddressInput {
  label?: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export const getAddressesFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<{ items: StoreAddress[] }>("/api/v1/store/account/addresses");
});

export const createAddressFn = createServerFn({ method: "POST" })
  .inputValidator((data: AddressInput) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: StoreAddress }>("/api/v1/store/account/addresses", {
      method: "POST",
      body: data,
    });
  });

export const updateAddressFn = createServerFn({ method: "POST" })
  .inputValidator((data: { id: string; patch: Partial<AddressInput> }) => data)
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: StoreAddress }>(`/api/v1/store/account/addresses/${encodeURIComponent(data.id)}`, {
      method: "PATCH",
      body: data.patch,
    });
  });

export const setDefaultAddressFn = createServerFn({ method: "POST" })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    return serverApiFetch<{ item: StoreAddress }>(`/api/v1/store/account/addresses/${encodeURIComponent(id)}/default`, {
      method: "PATCH",
    });
  });

export const deleteAddressFn = createServerFn({ method: "POST" })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    return serverApiFetch<{ ok: boolean }>(`/api/v1/store/account/addresses/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  });

export interface StoreCartItem {
  id: string;
  customerId: string;
  productId: string;
  sizes: Record<string, number>;
  note: string;
  printOptions: string[];
  artwork: { name: string; type: string; dataUrl: string } | null;
}

export const getCartFn = createServerFn({ method: "GET" }).handler(async () => {
  return serverApiFetch<{ items: StoreCartItem[] }>("/api/v1/store/account/cart");
});

export const addCartItemFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: {
      productId: string;
      sizes: Record<string, number>;
      note?: string;
      printOptions?: string[];
      artwork?: { name: string; type: string; dataUrl: string } | null;
    }) => data,
  )
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: StoreCartItem }>("/api/v1/store/account/cart", {
      method: "POST",
      body: data,
    });
  });

export const updateCartItemFn = createServerFn({ method: "POST" })
  .inputValidator(
    (data: { id: string; sizes?: Record<string, number>; note?: string; printOptions?: string[] }) => data,
  )
  .handler(async ({ data }) => {
    return serverApiFetch<{ item: StoreCartItem }>(`/api/v1/store/account/cart/${encodeURIComponent(data.id)}`, {
      method: "PATCH",
      body: { sizes: data.sizes, note: data.note, printOptions: data.printOptions },
    });
  });

export const removeCartItemFn = createServerFn({ method: "POST" })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    return serverApiFetch<{ ok: boolean }>(`/api/v1/store/account/cart/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  });

export const clearCartFn = createServerFn({ method: "POST" }).handler(async () => {
  return serverApiFetch<{ ok: boolean }>("/api/v1/store/account/cart", {
    method: "DELETE",
  });
});
