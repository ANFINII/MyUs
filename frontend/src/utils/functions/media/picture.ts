import { PictureImageOut } from 'types/internal/media/output'

export const PICTURE_IMAGE_MAX = 5

export const pictureImageLabel = (image: PictureImageOut): string => `${image.width} × ${image.height} / ${image.format}`
