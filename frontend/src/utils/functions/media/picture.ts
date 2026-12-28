import { PictureImageOut } from 'api/schema/media'

export const PICTURE_IMAGE_MAX = 5
export const PICTURE_ACCEPT = 'image/jpeg,image/png'

export const pictureImageLabel = (image: PictureImageOut): string => `${image.width} × ${image.height}`
