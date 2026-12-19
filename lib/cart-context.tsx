
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";

export type CartItem = {
  productId: string;
  size: string;
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  addToCart: (productId: string, size: string) => void;
  removeFromCart: (productId: string, size: string) => void;
  updateQuantity: (
    productId: string,
    size: string,
    quantity: number
  ) => void;
  cartCount: number;

  wishlist: string[];
  addToWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
};

const CartContext = createContext<CartContextType | undefined>(
  undefined
);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Load guest shopping data from localStorage
  const loadGuestData = () => {
    try {
      const savedCart = localStorage.getItem("royal-wardrobe-cart");
      const savedWishlist = localStorage.getItem(
        "royal-wardrobe-wishlist"
      );

      const parsedCart = savedCart ? JSON.parse(savedCart) : [];
      const parsedWishlist = savedWishlist
        ? JSON.parse(savedWishlist)
        : [];

      setItems(Array.isArray(parsedCart) ? parsedCart : []);
      setWishlist(
        Array.isArray(parsedWishlist) ? parsedWishlist : []
      );
    } catch {
      console.error("Could not load guest shopping data.");
      setItems([]);
      setWishlist([]);
    }
  };

  // Load shopping data from Supabase for logged-in users
  const loadUserData = async (id: string) => {
    const supabase = createClient();

    const [cartResult, wishlistResult] = await Promise.all([
      supabase
        .from("cart_items")
        .select("product_id, size, quantity")
        .eq("user_id", id),

      supabase
        .from("wishlist_items")
        .select("product_id")
        .eq("user_id", id),
    ]);

    if (cartResult.error || wishlistResult.error) {
      console.error(
        "Could not load account shopping data:",
        cartResult.error || wishlistResult.error
      );
      return false;
    }

    setItems(
      (cartResult.data || []).map((item) => ({
        productId: item.product_id,
        size: item.size,
        quantity: item.quantity,
      }))
    );

    setWishlist(
      (wishlistResult.data || []).map((item) => item.product_id)
    );

    return true;
  };

  // Check login status and listen for login/logout changes
  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const loadShoppingData = async (id: string | null) => {
      setLoaded(false);
      setUserId(id);

      if (id) {
        const success = await loadUserData(id);

        if (!success && active) {
          setItems([]);
          setWishlist([]);
        }
      } else {
        loadGuestData();
      }

      if (active) {
        setLoaded(true);
      }
    };

    supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;

      const id = error ? null : data.user?.id ?? null;
      void loadShoppingData(id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadShoppingData(session?.user.id ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Save guest data locally (account data is saved in Supabase)
  useEffect(() => {
    if (loaded && !userId) {
      localStorage.setItem(
        "royal-wardrobe-cart",
        JSON.stringify(items)
      );

      localStorage.setItem(
        "royal-wardrobe-wishlist",
        JSON.stringify(wishlist)
      );
    }
  }, [items, wishlist, loaded, userId]);

  // Add item to cart
  const addToCart = (productId: string, size: string) => {
    const existing = items.find(
      (item) =>
        item.productId === productId && item.size === size
    );

    const updatedItem = existing
      ? { ...existing, quantity: existing.quantity + 1 }
      : { productId, size, quantity: 1 };

    const nextItems = existing
      ? items.map((item) =>
          item.productId === productId && item.size === size
            ? updatedItem
            : item
        )
      : [...items, updatedItem];

    setItems(nextItems);

    if (userId) {
      const supabase = createClient();

      void supabase.from("cart_items").upsert(
        {
          user_id: userId,
          product_id: productId,
          size,
          quantity: updatedItem.quantity,
        },
        { onConflict: "user_id,product_id,size" }
      ).then(({ error }) => {
        if (error) console.error("Cart sync failed:", error.message);
      });
    }
  };

  // Remove item from cart
  const removeFromCart = (productId: string, size: string) => {
    setItems((current) =>
      current.filter(
        (item) =>
          !(item.productId === productId && item.size === size)
      )
    );

    if (userId) {
      const supabase = createClient();

      void supabase
        .from("cart_items")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", productId)
        .eq("size", size)
        .then(({ error }) => {
          if (error) console.error("Cart removal failed:", error.message);
        });
    }
  };

  // Update cart quantity
  const updateQuantity = (
    productId: string,
    size: string,
    quantity: number
  ) => {
    if (quantity < 1) return;

    setItems((current) =>
      current.map((item) =>
        item.productId === productId && item.size === size
          ? { ...item, quantity }
          : item
      )
    );

    if (userId) {
      const supabase = createClient();

      void supabase
        .from("cart_items")
        .update({ quantity })
        .eq("user_id", userId)
        .eq("product_id", productId)
        .eq("size", size)
        .then(({ error }) => {
          if (error) console.error("Quantity sync failed:", error.message);
        });
    }
  };

  // Add product to wishlist
  const addToWishlist = (productId: string) => {
    setWishlist((current) =>
      current.includes(productId)
        ? current
        : [...current, productId]
    );

    if (userId) {
      const supabase = createClient();

      void supabase.from("wishlist_items").upsert(
        {
          user_id: userId,
          product_id: productId,
        },
        { onConflict: "user_id,product_id" }
      ).then(({ error }) => {
        if (error) console.error("Wishlist sync failed:", error.message);
      });
    }
  };

  // Remove product from wishlist
  const removeFromWishlist = (productId: string) => {
    setWishlist((current) =>
      current.filter((id) => id !== productId)
    );

    if (userId) {
      const supabase = createClient();

      void supabase
        .from("wishlist_items")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", productId)
        .then(({ error }) => {
          if (error) console.error("Wishlist removal failed:", error.message);
        });
    }
  };

  const isWishlisted = (productId: string) => {
    return wishlist.includes(productId);
  };

  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        cartCount,
        wishlist,
        addToWishlist,
        removeFromWishlist,
        isWishlisted,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
