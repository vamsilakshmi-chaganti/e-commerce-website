import { CartItem } from "@/types/product";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ShoppingCart, Minus, Plus, Trash2, Copy } from "lucide-react";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from "@/components/ui/badge";
import QRCode from 'react-qr-code';

interface CartSidebarProps {
  cart: CartItem[];
  total: number;
  itemCount: number;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export const CartSidebar = ({
  cart,
  total,
  itemCount,
  onUpdateQuantity,
  onRemove,
  onClear,
}: CartSidebarProps) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="relative gap-2">
          <ShoppingCart className="w-5 h-5" />
          Cart
          {itemCount > 0 && (
            <Badge variant="default" className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center">
              {itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-lg flex flex-col">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            Shopping Cart
            {itemCount > 0 && (
              <Badge variant="secondary">{itemCount} items</Badge>
            )}
          </SheetTitle>
        </SheetHeader>
        
        <div className="flex-1 overflow-y-auto py-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <ShoppingCart className="w-16 h-16 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Your cart is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 p-4 border rounded-lg">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-20 object-cover rounded"
                  />
                  <div className="flex-1 space-y-2">
                    <div className="flex justify-between">
                      <h4 className="font-medium">{item.name}</h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onRemove(item.id)}
                        className="h-8 w-8"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground">₹{item.price.toFixed(2)}</p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
                        className="h-8 w-8"
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <span className="w-8 text-center font-medium">{item.quantity}</span>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        className="h-8 w-8"
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t pt-4 space-y-4">
            <div className="flex justify-between text-lg font-semibold">
              <span>Total:</span>
              <span className="text-primary">₹{total.toFixed(2)}</span>
            </div>
            <div className="space-y-2">
              <Dialog open={open} onOpenChange={(val) => setOpen(val)}>
                <DialogTrigger asChild>
                  <Button className="w-full" size="lg" onClick={() => setOpen(true)}>
                    Proceed to Payment
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Payment</DialogTitle>
                    <p className="text-sm text-muted-foreground">Review your amount and use the helpers to pay via UPI.</p>
                  </DialogHeader>
                  <div className="mt-4 space-y-3">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>₹{total.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST (18%)</span>
                      <span>₹{(total * 0.18).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Total</span>
                      <span>₹{(total * 1.18).toFixed(2)}</span>
                    </div>

                    <div className="pt-2 border-t">
                      <h4 className="font-medium mb-2">Pay with UPI</h4>
                      <div className="flex items-center gap-2 mb-3">
                        <img src="/upi-logo.svg" alt="UPI" className="w-6 h-6" />
                        <span className="font-medium">test@upi</span>
                      </div>

                      <div className="flex items-start gap-4">
                        <div className="bg-white p-2 rounded-md shadow-sm" aria-hidden>
                          <QRCode value={`upi://pay?pa=${encodeURIComponent('test@upi')}&pn=${encodeURIComponent('Shop')}&am=${encodeURIComponent((total*1.18).toFixed(2))}&cu=INR&tn=${encodeURIComponent('Shop payment')}`} size={96} />
                        </div>

                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground">Scan this QR in your UPI app or copy the UPI URI below.</p>
                          <div className="flex gap-2 mt-3">
                            <button className="btn flex items-center gap-2 transform transition-all duration-200 hover:scale-105 hover:shadow-md focus:scale-105 focus:shadow-md group" onClick={async () => { try { const uri = `upi://pay?pa=${encodeURIComponent('test@upi')}&pn=${encodeURIComponent('Shop')}&am=${encodeURIComponent((total*1.18).toFixed(2))}&cu=INR&tn=${encodeURIComponent('Shop payment')}`; await navigator.clipboard.writeText(uri); alert('Copied UPI URI'); } catch { alert('Copy failed'); } }}>
                              <Copy className="w-4 h-4 transition-transform duration-200 group-hover:-translate-y-0.5" />
                              <span className="transition-colors duration-150">Copy UPI URI</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter className="mt-4">
                    <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button
                variant="outline"
                className="w-full"
                onClick={onClear}
              >
                Clear Cart
              </Button>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};
