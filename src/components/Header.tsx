import { CartSidebar } from "./CartSidebar";
import { CartItem } from "@/types/product";
import { Store } from "lucide-react";

interface HeaderProps {
  cart: CartItem[];
  total: number;
  itemCount: number;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export const Header = ({
  cart,
  total,
  itemCount,
  onUpdateQuantity,
  onRemove,
  onClear,
}: HeaderProps) => {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2">
          <Store className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold">ShopHub</h1>
        </div>
        <CartSidebar
          cart={cart}
          total={total}
          itemCount={itemCount}
          onUpdateQuantity={onUpdateQuantity}
          onRemove={onRemove}
          onClear={onClear}
        />
      </div>
    </header>
  );
};
