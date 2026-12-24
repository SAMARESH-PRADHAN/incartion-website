import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "./query-keys";
import {
  addCartItemFn,
  addWishlistItemFn,
  clearCartFn,
  createAddressFn,
  deleteAddressFn,
  getAddressesFn,
  getCartFn,
  getWishlistFn,
  removeCartItemFn,
  removeWishlistItemFn,
  setDefaultAddressFn,
  updateAddressFn,
  updateCartItemFn,
  type AddressInput,
} from "./account.server";
import { cancelOrderFn, createOrderFn, getOrdersFn } from "./orders.server";

export function useDbCart(enabled = true) {
  return useQuery({
    queryKey: queryKeys.cart.list(),
    queryFn: () => getCartFn(),
    enabled,
    staleTime: 15_000,
  });
}

export function useCartMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.cart.all });

  const addItem = useMutation({
    mutationFn: (data: {
      productId: string;
      sizes: Record<string, number>;
      note?: string;
      printOptions?: string[];
      artwork?: { name: string; type: string; dataUrl: string } | null;
    }) => addCartItemFn({ data }),
    onSuccess: invalidate,
  });

  const updateItem = useMutation({
    mutationFn: (data: { id: string; sizes?: Record<string, number>; note?: string; printOptions?: string[] }) =>
      updateCartItemFn({ data }),
    onSuccess: invalidate,
  });

  const removeItem = useMutation({
    mutationFn: (id: string) => removeCartItemFn({ data: id }),
    onSuccess: invalidate,
  });

  const clearCart = useMutation({
    mutationFn: () => clearCartFn(),
    onSuccess: invalidate,
  });

  return { addItem, updateItem, removeItem, clearCart };
}

export function useDbAddresses(enabled = true) {
  return useQuery({
    queryKey: queryKeys.addresses.list(),
    queryFn: () => getAddressesFn(),
    enabled,
    staleTime: 30_000,
  });
}

export function useAddressMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.addresses.all });

  const createAddress = useMutation({
    mutationFn: (data: AddressInput) => createAddressFn({ data }),
    onSuccess: invalidate,
  });

  const updateAddress = useMutation({
    mutationFn: (data: { id: string; patch: Partial<AddressInput> }) => updateAddressFn({ data }),
    onSuccess: invalidate,
  });

  const setDefaultAddress = useMutation({
    mutationFn: (id: string) => setDefaultAddressFn({ data: id }),
    onSuccess: invalidate,
  });

  const deleteAddress = useMutation({
    mutationFn: (id: string) => deleteAddressFn({ data: id }),
    onSuccess: invalidate,
  });

  return { createAddress, updateAddress, setDefaultAddress, deleteAddress };
}

export function useDbOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.list(),
    queryFn: () => getOrdersFn(),
    enabled,
    staleTime: 15_000,
  });
}

export function useOrderMutations() {
  const qc = useQueryClient();

  const createOrder = useMutation({
    mutationFn: (data: Record<string, unknown>) => createOrderFn({ data }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.cart.all });
    },
  });

  const cancelOrder = useMutation({
    mutationFn: (id: string) => cancelOrderFn({ data: id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
    },
  });

  return { createOrder, cancelOrder };
}

export function useDbWishlist(enabled = true) {
  return useQuery({
    queryKey: queryKeys.wishlist.list(),
    queryFn: () => getWishlistFn(),
    enabled,
    staleTime: 30_000,
  });
}

export function useWishlistMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: queryKeys.wishlist.all });

  const addWishlistItem = useMutation({
    mutationFn: (productId: string) => addWishlistItemFn({ data: productId }),
    onSuccess: invalidate,
  });

  const removeWishlistItem = useMutation({
    mutationFn: (productId: string) => removeWishlistItemFn({ data: productId }),
    onSuccess: invalidate,
  });

  return { addWishlistItem, removeWishlistItem };
}
