import { type SchemaTypeDefinition } from 'sanity'
import product from '../schemas/product'
import order from '../schemas/order'
import siteSettings from '../schemas/siteSettings'
import coupon from '../schemas/coupon'
import review from '../schemas/review'
import stockAlert from '../schemas/stockAlert'
import customer from '../schemas/customer'
import banner from '../schemas/banner'
import announcement from '../schemas/announcement'

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, order, coupon, review, stockAlert, customer, banner, announcement, siteSettings],
}
