import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/hooks/useCart";
import { useToast } from "@/hooks/use-toast";

type Shipping = {
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
};

const Checkout = () => {
  const { cart, clearCart, total } = useCart();
  const [loading, setLoading] = useState(false);
  const [shipping, setShipping] = useState<Shipping>({ name: '', address1: '', address2: '', city: '', state: '', pincode: '', phone: '' });
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [paymentMethod, setPaymentMethod] = useState<'UPI'|'CARD'|'COD'>('UPI');
  const navigate = useNavigate();
  const { toast } = useToast();

  const subtotal = total;
  const gstRate = 0.18; // 18%
  const gst = +(subtotal * gstRate).toFixed(2);
  const grandTotal = +(subtotal + gst).toFixed(2);

  const validateShipping = () => {
    const e: Record<string,string> = {};
    if (!shipping.name || shipping.name.trim().length < 2) e.name = 'Enter your full name';
    if (!shipping.address1 || shipping.address1.trim().length < 5) e.address1 = 'Enter a valid address';
    if (!shipping.city || shipping.city.trim().length < 2) e.city = 'Enter city';
    if (!shipping.state || shipping.state.trim().length < 2) e.state = 'Enter state';
    if (!/^[0-9]{6}$/.test(shipping.pincode || '')) e.pincode = 'Pincode must be 6 digits';
    if (!/^[0-9]{10}$/.test(shipping.phone || '')) e.phone = 'Phone must be 10 digits';
    setErrors(e);
    if (Object.keys(e).length > 0) {
      toast({ title: 'Invalid shipping', description: 'Please correct the highlighted fields' });
      return false;
    }
    return true;
  };

  const onBlurValidate = (field: keyof Shipping) => {
    const val = (shipping[field] || '').toString();
    const e = { ...errors };
    if (field === 'name') {
      if (!val || val.trim().length < 2) e.name = 'Enter your full name'; else delete e.name;
    }
    if (field === 'address1') {
      if (!val || val.trim().length < 5) e.address1 = 'Enter a valid address'; else delete e.address1;
    }
    if (field === 'city') {
      if (!val || val.trim().length < 2) e.city = 'Enter city'; else delete e.city;
    }
    if (field === 'state') {
      if (!val || val.trim().length < 2) e.state = 'Enter state'; else delete e.state;
    }
    if (field === 'pincode') {
      if (!/^[0-9]{6}$/.test(val)) e.pincode = 'Pincode must be 6 digits'; else delete e.pincode;
    }
    if (field === 'phone') {
      if (!/^[0-9]{10}$/.test(val)) e.phone = 'Phone must be 10 digits'; else delete e.phone;
    }
    setErrors(e);
  };

  const placeOrder = async () => {
    setLoading(true);
    try {
      const base = import.meta.env.VITE_BACKEND_URL || '';
      if (!validateShipping()) { setLoading(false); return; }
      const payload = {
        items: cart,
        subtotal,
        gst,
        total: grandTotal,
        shipping,
        paymentMethod,
      };
      const headers: Record<string,string> = { 'Content-Type': 'application/json' };
      // In development you can set VITE_DEV_API_KEY to send x-api-key automatically
      const devKey = import.meta.env.VITE_DEV_API_KEY;
      if (devKey) headers['x-api-key'] = devKey as string;

      // if payment via UPI or CARD, call payments create endpoint (stub)
      if (paymentMethod === 'UPI' || paymentMethod === 'CARD') {
        const payRes = await fetch(`${base.replace(/\/$/, '')}/api/payments/create`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: grandTotal, method: paymentMethod }) });
        if (!payRes.ok) throw new Error('Payment initialization failed');
        const payJson = await payRes.json();
        if (!payJson || !payJson.paymentId) throw new Error('Invalid payment response');
        // In production, we'd redirect to payment provider or open modal. Here we treat it as successful pre-authorize.
      }

      const res = await fetch(`${base.replace(/\/$/, '')}/api/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(()=>null);
        throw new Error(errJson?.error || 'Failed to place order');
      }
      const data = await res.json();
      clearCart();
      toast({ title: 'Order placed', description: 'Thank you for your purchase!' });
      navigate(`/order-confirmation/${data.id}`);
    } catch (e:any) {
      console.error(e);
      toast({ title: 'Order failed', description: e.message || 'Please try again' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-8">
      <h2 className="text-2xl font-bold mb-4">Checkout</h2>
      {cart.length === 0 ? (
        <p>Your cart is empty. Add items before placing an order.</p>
      ) : (
        <div className="space-y-4">
          <div className="border p-4 rounded">
            <h3 className="font-semibold mb-2">Shipping Address</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <input placeholder="Full name" value={shipping.name} onChange={e=>setShipping({...shipping, name: e.target.value})} onBlur={()=>onBlurValidate('name')} className={`input ${errors.name ? 'border-red-500' : ''}`} />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>
              <div>
                <input placeholder="Phone" value={shipping.phone} onChange={e=>setShipping({...shipping, phone: e.target.value})} onBlur={()=>onBlurValidate('phone')} className={`input ${errors.phone ? 'border-red-500' : ''}`} />
                {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
              </div>
              <div className="col-span-2">
                <input placeholder="Address line 1" value={shipping.address1} onChange={e=>setShipping({...shipping, address1: e.target.value})} onBlur={()=>onBlurValidate('address1')} className={`input ${errors.address1 ? 'border-red-500' : ''} col-span-2`} />
                {errors.address1 && <p className="text-xs text-red-500 mt-1">{errors.address1}</p>}
              </div>
              <input placeholder="Address line 2" value={shipping.address2} onChange={e=>setShipping({...shipping, address2: e.target.value})} className="input col-span-2" />
              <div>
                <input placeholder="City" value={shipping.city} onChange={e=>setShipping({...shipping, city: e.target.value})} onBlur={()=>onBlurValidate('city')} className={`input ${errors.city ? 'border-red-500' : ''}`} />
                {errors.city && <p className="text-xs text-red-500 mt-1">{errors.city}</p>}
              </div>
              <div>
                <input placeholder="State" value={shipping.state} onChange={e=>setShipping({...shipping, state: e.target.value})} onBlur={()=>onBlurValidate('state')} className={`input ${errors.state ? 'border-red-500' : ''}`} />
                {errors.state && <p className="text-xs text-red-500 mt-1">{errors.state}</p>}
              </div>
              <div>
                <input placeholder="Pincode" value={shipping.pincode} onChange={e=>setShipping({...shipping, pincode: e.target.value})} onBlur={()=>onBlurValidate('pincode')} className={`input ${errors.pincode ? 'border-red-500' : ''}`} />
                {errors.pincode && <p className="text-xs text-red-500 mt-1">{errors.pincode}</p>}
              </div>
            </div>
          </div>

          <div className="border p-4 rounded">
            <h3 className="font-semibold mb-2">Items</h3>
            {cart.map((it) => (
              <div key={it.id} className="flex justify-between">
                <div>{it.name} x {it.quantity}</div>
                <div>₹{(it.price * it.quantity).toFixed(2)}</div>
              </div>
            ))}
            <div className="flex justify-between font-semibold mt-2">Subtotal <span>₹{subtotal.toFixed(2)}</span></div>
          </div>

          <div className="border p-4 rounded">
            <h3 className="font-semibold mb-2">Order Summary</h3>
            <div className="space-y-1">
              <div className="flex justify-between">Subtotal <span>₹{subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between">GST (18%) <span>₹{gst.toFixed(2)}</span></div>
              <div className="flex justify-between font-semibold">Total <span>₹{grandTotal.toFixed(2)}</span></div>
            </div>
          </div>

          <div className="border p-4 rounded">
            <h3 className="font-semibold mb-2">Payment Options</h3>
            <div className="space-y-2">
              <label className="flex items-center gap-2"><input type="radio" name="payment" checked={paymentMethod==='UPI'} onChange={()=>setPaymentMethod('UPI')} /> UPI</label>
              <label className="flex items-center gap-2"><input type="radio" name="payment" checked={paymentMethod==='CARD'} onChange={()=>setPaymentMethod('CARD')} /> Credit / Debit Card</label>
              <label className="flex items-center gap-2"><input type="radio" name="payment" checked={paymentMethod==='COD'} onChange={()=>setPaymentMethod('COD')} /> Cash on Delivery</label>
            </div>
          </div>

          <div>
            <button className="btn btn-primary" onClick={placeOrder} disabled={loading || Object.keys(errors).length > 0}>{loading ? 'Placing…' : 'Place Order'}</button>
            {Object.keys(errors).length > 0 && <p className="text-sm text-red-500 mt-2">Please fix the highlighted errors before placing the order.</p>}
          </div>
        </div>
      )}
    </div>
  );
};

export default Checkout;
