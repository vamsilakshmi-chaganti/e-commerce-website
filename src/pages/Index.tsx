import { products as localProducts } from "@/data/products";
import { useCart } from "@/hooks/useCart";
import { ProductCard } from "@/components/ProductCard";
import { Header } from "@/components/Header";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { fetchProducts } from "@/lib/api";

const Index = () => {
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart, total, itemCount } = useCart();
  const { toast } = useToast();
  const [products, setProducts] = useState(() => localProducts as typeof localProducts);

  useEffect(() => {
    let mounted = true;
    fetchProducts().then((p) => {
      if (mounted) setProducts(p as any);
    });
    return () => { mounted = false };
  }, []);

  const handleAddToCart = (product: typeof products[0]) => {
    addToCart(product);
    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header
        cart={cart}
        total={total}
        itemCount={itemCount}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onClear={clearCart}
      />
      
      <main className="container py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Featured Products</h2>
          <p className="text-muted-foreground">Discover our curated selection of premium products</p>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      </main>
    </div>
  );
};

export default Index;
