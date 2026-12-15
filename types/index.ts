import type { SanityImageSource } from '@sanity/image-url'

export type Gender = 'men' | 'women' | 'unisex'

export interface SizeOption {
  _key: string
  size: string
  stock: number
}

/** Product as shown on cards (shop, home page, search). */
export interface ProductCardData {
  _id: string
  name: string
  slug: string
  price: number
  originalPrice?: number | null
  badge?: 'new' | 'bestseller' | 'limited' | 'staffpick' | null
  /** Total pieces available (sum of all sizes for sized products). */
  stock: number
  gender: Gender
  subcategory: string
  image?: SanityImageSource | null
  hoverImage?: SanityImageSource | null
  rating?: number | null
  reviewCount?: number
  _createdAt?: string
}

/** Full product for the product page. */
export interface Product extends Omit<ProductCardData, 'image' | 'hoverImage'> {
  weight?: number
  images?: (SanityImageSource & { _key: string })[]
  description?: string
  sizes?: SizeOption[] | null
  care?: string
}

export interface Review {
  _id: string
  name: string
  rating: number
  title?: string
  body: string
  verified?: boolean
  createdAt: string
}

export interface SiteSettings {
  ownerEmail?: string
  contactEmail?: string
  phone?: string
  instagram?: string
  address?: string
  shippingFee?: number
  freeShippingAbove?: number
  codEnabled?: boolean
  codFee?: number
  codMaxOrder?: number
  giftWrapFee?: number
  deliveryMinDays?: number
  deliveryMaxDays?: number
  announcement?: string
  heroImages?: (SanityImageSource & { _key: string })[]
  heroHeading?: string
  heroSubheading?: string
  storyImage?: SanityImageSource
}

export interface CartItem {
  /** productId, or productId:sizeKey for sized products */
  key: string
  productId: string
  sizeKey?: string
  size?: string
  slug: string
  name: string
  price: number
  image?: string
  quantity: number
  maxQuantity: number
}

export interface SavedProduct {
  productId: string
  slug: string
  name: string
  price: number
  image?: string
}

export interface AppliedCoupon {
  code: string
  discount: number
  description: string
}
