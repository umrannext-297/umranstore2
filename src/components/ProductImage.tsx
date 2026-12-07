import React, { useEffect, useState } from 'react';
import { Product } from '../data/products';
import { GarmentGraphic } from './GarmentGraphic';
import { recolorGarmentImage } from '../utils/recolorGarment';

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
  const baseHex = product.colors[0]?.hex || '#F3E398';
  const targetHex = colorHex || baseHex;
  const [displaySrc, setDisplaySrc] = useState<string>(product.image);

  // Special multi-shawl framing for Kyoto Garden Shawl (umr-04 has all 3 colors side-by-side)
  const isMultiShawlComposite = product.id === 'umr-04';
  const colorIndex = product.colors.findIndex(
    (c) => c.hex.toLowerCase() === targetHex.toLowerCase()
  );

  useEffect(() => {
    setHasError(false);
    if (!product.image) {
      setDisplaySrc('');
      return;
    }

    // For umr-04 composite photo, only recolor if a custom color outside the 3 shawls is picked
    if (isMultiShawlComposite && colorIndex >= 0 && colorIndex <= 2) {
      setDisplaySrc(product.image);
      return;
    }

    if (targetHex.toLowerCase() === baseHex.toLowerCase()) {
      setDisplaySrc(product.image);
      return;
    }

    let cancelled = false;
    void recolorGarmentImage({
      imageSrc: product.image,
      baseHex,
      targetHex,
      productId: product.id,
    })
      .then((recoloredUrl) => {
        if (!cancelled) {
          setDisplaySrc(recoloredUrl);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDisplaySrc(product.image);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [product.image, product.id, baseHex, targetHex, isMultiShawlComposite, colorIndex]);

  if (hasError || !product.image) {
    return (
      <GarmentGraphic
        type={product.graphicType}
        colorHex={targetHex}
        code={product.code}
        isHovered={isHovered}
        className={className}
      />
    );
  }

  let compositeFocusStyle: React.CSSProperties | undefined;
  if (isMultiShawlComposite && colorIndex >= 0 && colorIndex <= 2) {
    const focusPositions = ['22% 55%', '52% 55%', '80% 55%'];
    const scales = [1.22, 1.32, 1.32];
    compositeFocusStyle = {
      objectPosition: focusPositions[colorIndex],
      transform: `scale(${isHovered ? scales[colorIndex] + 0.05 : scales[colorIndex]})`,
      transformOrigin: focusPositions[colorIndex],
    };
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#F2EDE4] ${className}`}>
      <img
        src={displaySrc || product.image}
        alt={`${product.name} — ${product.syariatNotes}`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setHasError(true)}
        style={compositeFocusStyle}
        className={`w-full h-full object-cover object-center transition-all duration-300 ease-out ${
          !compositeFocusStyle ? (isHovered ? 'scale-105' : 'scale-100') : ''
        } ${imgClassName}`}
      />
    </div>
  );
};
