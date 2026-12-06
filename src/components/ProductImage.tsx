import React, { useState } from 'react';
import { Product } from '../data/products';
import { GarmentGraphic } from './GarmentGraphic';

interface ProductImageProps {
  product: Product;
  colorHex?: string;
  isHovered?: boolean;
  className?: string;
  imgClassName?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  product,
  colorHex,
  isHovered = false,
  className = '',
  imgClassName = '',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError || !product.image) {
    return (
      <GarmentGraphic
        type={product.graphicType}
        colorHex={colorHex || product.colors[0]?.hex}
        code={product.code}
        isHovered={isHovered}
        className={className}
      />
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#F2EDE4] ${className}`}>
      <img
        src={product.image}
        alt={`${product.name} — ${product.syariatNotes}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover object-center transition-transform duration-500 ease-out ${
          isHovered ? 'scale-105' : 'scale-100'
        } ${imgClassName}`}
      />
    </div>
  );
};
