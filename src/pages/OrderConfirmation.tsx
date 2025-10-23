import { useParams, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import { Copy, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const OrderConfirmation = () => {
  const { id } = useParams();
  const [order, setOrder] = useState<any>(null);
  const [Qr, setQr] = useState<any>(null);
  const { toast } = useToast();

  useEffect(() => {
    let mounted = true;
    async function fetchOrder() {
      try {
        const res = await fetch(`/api/orders/${id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (mounted) setOrder(data);
        // no dynamic QR import; UI will display qrData as text unless react-qr-code is installed
      } catch (e) {
        console.error(e);
      }
    }
    fetchOrder();
    return () => { mounted = false };
  }, [id]);

  return (
    <div className="container py-8">
      <h2 className="text-2xl font-bold mb-4">Order Confirmation</h2>
      {order ? (
        <div>
          <p>Your order has been received.</p>
          <p className="mt-2">Order ID: <strong>{order._id || id}</strong></p>
          {order.payment && order.payment.qrData && (
            <div className="mt-4">
              <h3 className="font-semibold mb-2">Scan to Pay</h3>
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 border rounded bg-white shadow-md inline-block" data-qr-container>
                  <QRCode value={order.payment.qrData} />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <a href={order.payment.qrData} className="btn btn-primary flex items-center gap-2" rel="noreferrer" target="_blank">
                    <img src="/upi-logo.svg" alt="UPI" className="w-4 h-4" />
                    <span>Open in UPI app</span>
                  </a>

                  <button
                    className="btn flex items-center gap-2"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(order.payment.qrData);
                        toast({ title: 'Copied', description: 'UPI URI copied to clipboard' });
                      } catch (e) {
                        toast({ title: 'Copy failed', description: 'Please copy manually' });
                      }
                    }}
                  >
                    <Copy className="w-4 h-4" />
                    Copy UPI URI
                  </button>

                  <button
                    className="btn flex items-center gap-2"
                    onClick={() => {
                      try {
                        const svg = document.querySelector('[data-qr-container] svg') as SVGSVGElement | null;
                        if (!svg) { toast({ title: 'Not found', description: 'QR SVG not found' }); return; }
                        const svgData = new XMLSerializer().serializeToString(svg);
                        const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `order-${order._id || id}-qr.svg`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        URL.revokeObjectURL(url);
                        toast({ title: 'Downloaded', description: 'QR saved as SVG' });
                      } catch (e) {
                        toast({ title: 'Download failed', description: '' });
                      }
                    }}
                  >
                    <Download className="w-4 h-4" />
                    Download QR (SVG)
                  </button>
                </div>

                <p className="text-sm text-muted-foreground">If the UPI app doesn't open, copy the UPI URI and paste it into your UPI app's 'Pay' field.</p>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p>Loading...</p>
      )}
      <div className="mt-4">
        <Link to="/" className="btn">Continue Shopping</Link>
      </div>
    </div>
  );
};

export default OrderConfirmation;
