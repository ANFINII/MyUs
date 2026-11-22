import { PictureImage } from 'types/internal/media/output'
import { formatFileSize } from 'utils/functions/file'

export const PICTURE_IMAGE_MAX = 10

export const pictureImageLabel = (image: PictureImage): string => `${image.width} × ${image.height} px / ${formatFileSize(image.size)} / ${image.format}`
