import { defineQuery } from 'next-sanity'

const STOCK = `"stock": select(count(sizes) > 0 => math::sum(sizes[].stock), coalesce(stock, 0))`
const RATING = `"rating": math::avg(*[_type == "review" && approved == true && product._ref == ^._id].rating),
  "reviewCount": count(*[_type == "review" && approved == true && product._ref == ^._id])`
const CARD_FIELDS = `_id, _createdAt, name, "slug": slug.current, price, originalPrice, badge, ${STOCK}, gender, subcategory,
  "image": images[0], "hoverImage": images[1], ${RATING}`

export const FEATURED_PRODUCTS_QUERY = defineQuery(
  `*[_type == "product" && featured == true && defined(slug.current)] | order(_createdAt desc)[0...8]{${CARD_FIELDS}}`,
)

export const NEW_PRODUCTS_QUERY = defineQuery(
  `*[_type == "product" && defined(slug.current)] | order(_createdAt desc)[0...8]{${CARD_FIELDS}}`,
)

export const SHOP_PRODUCTS_QUERY = defineQuery(
  `*[_type == "product" && defined(slug.current)
    && ($gender == "" || gender == $gender || gender == "unisex")
    && ($category == "" || subcategory == $category)
    && price >= $minPrice && price <= $maxPrice
  ]{${CARD_FIELDS}}`,
)

export const SEARCH_QUERY = defineQuery(
  `*[_type == "product" && defined(slug.current) && (
      name match $term || description match $term || subcategory match $term || gender match $term
    )] | score(boost(name match $term, 3), description match $term) | order(_score desc)[0...40]{${CARD_FIELDS}}`,
)

export const PRODUCT_QUERY = defineQuery(
  `*[_type == "product" && slug.current == $slug][0]{
    _id, name, "slug": slug.current, price, originalPrice, badge, ${STOCK}, weight, gender, subcategory, images, description, care,
    "sizes": sizes[]{_key, size, "stock": coalesce(stock, 0)},
    ${RATING}
  }`,
)

export const PRODUCT_REVIEWS_QUERY = defineQuery(
  `*[_type == "review" && approved == true && product._ref == $id] | order(createdAt desc)[0...50]{
    _id, "name": coalesce(reviewerName, name), rating, title, "body": coalesce(comment, body), verified, "createdAt": coalesce(createdAt, _createdAt)
  }`,
)

export const RELATED_PRODUCTS_QUERY = defineQuery(
  `*[_type == "product" && defined(slug.current) && _id != $id && (subcategory == $category || gender == $gender)]
    | order((subcategory == $category) desc, _createdAt desc)[0...4]{${CARD_FIELDS}}`,
)

export const ALL_SLUGS_QUERY = defineQuery(`*[_type == "product" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`)

export const SETTINGS_QUERY = defineQuery(`*[_id == "siteSettings"][0]`)

export const PROMO_COUPON_QUERY = defineQuery(
  `*[_type == "coupon" && active == true && showOnSite == true && (!defined(expiresAt) || expiresAt > now())] | order(_updatedAt desc)[0]{
    code, type, value, minOrder
  }`,
)

const CATS = ['rings', 'earrings', 'necklaces', 'anklets', 'bracelets', 'pendants', 'bangles', 'chains', 'cufflinks']
export const CATEGORY_TILES_QUERY = defineQuery(
  `{${CATS.map(
    (c) => `"${c}": { "image": *[_type == "product" && subcategory == "${c}" && defined(images[0])] | order(featured desc, _createdAt desc)[0].images[0], "count": count(*[_type == "product" && subcategory == "${c}"]) }`,
  ).join(', ')}}`,
)

export const HOME_REVIEWS_QUERY = defineQuery(
  `*[_type == "review" && approved == true && rating >= 4 && length(coalesce(comment, body)) > 20] | order(_createdAt desc)[0...6]{
    _id, "name": coalesce(reviewerName, name), rating, "body": coalesce(comment, body), "product": product->name
  }`,
)

export const BANNERS_QUERY = defineQuery(
  `*[_type == "banner" && active != false && defined(image.asset)] | order(order asc, _createdAt desc)[0...5]{
    _id, title, subtitle, image, buttonText, buttonLink
  }`,
)

export const ANNOUNCEMENT_QUERY = defineQuery(
  `*[_type == "announcement" && active != false] | order(_updatedAt desc)[0]{ message, linkText, linkUrl }`,
)
