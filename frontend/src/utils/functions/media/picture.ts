import { PictureImage } from 'types/internal/media/output'

export const PICTURE_IMAGE_MAX = 5

export const pictureImageLabel = (image: PictureImage): string => `${image.width} × ${image.height} px / ${image.format}`
