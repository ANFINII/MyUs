import { useTranslation } from 'react-i18next'
import { Menu, usePlaybackRateOptions, useQualityOptions } from '@videojs/react'
import { GearIcon } from '@videojs/react/icons'
import cx from 'utils/functions/cx'
import sheetStyle from './SettingsMenu.module.scss'
import style from './Video.module.scss'

const NORMAL_SPEED = 1
const AUTO_QUALITY = 'auto'

export default function VideoSettingsMenu(): React.JSX.Element {
  const { t } = useTranslation()
  const playbackRate = usePlaybackRateOptions()
  const quality = useQualityOptions()

  const hasPlaybackRate = playbackRate?.state.availability === 'available'
  const hasQuality = quality?.state.availability === 'available'

  const speedLabel = (value: number, label: string): string => (value === NORMAL_SPEED ? t('video.normalSpeed') : label)
  const qualityLabel = (value: string, label: string): string => (value === AUTO_QUALITY ? t('video.autoQuality') : label)
  const qualityOptions = quality ? [...quality.options.slice(0, 1), ...quality.options.slice(1).reverse()] : []

  if (!hasPlaybackRate && !hasQuality) return <></>

  return (
    <Menu.Root side="top" align="end">
      <Menu.Trigger className={style.button} aria-label={t('video.settings')} render={<button type="button" />}>
        <GearIcon />
      </Menu.Trigger>
      <Menu.Popup className={cx(style.menu, sheetStyle.sheet)}>
        <Menu.Content className={style.menu_content}>
          <div className={style.menu_title}>{t('video.settings')}</div>
          {hasPlaybackRate && (
            <Menu.Root>
              <Menu.Trigger
                className={style.menu_item}
                render={(props) => (
                  <div {...props}>
                    <span>{t('video.speed')}</span>
                    <span className={style.menu_value}>{speedLabel(Number(playbackRate.value), playbackRate.selectedLabel)}</span>
                  </div>
                )}
              />
              <Menu.Content className={style.menu_content}>
                <Menu.Item className={style.menu_back}>
                  <span aria-hidden="true">←</span>
                  {t('status.back')}
                </Menu.Item>
                <Menu.RadioGroup value={playbackRate.value} onValueChange={playbackRate.setValue} aria-label={t('video.speed')}>
                  {playbackRate.options.map((option) => (
                    <Menu.RadioItem key={option.value} value={option.value} disabled={option.disabled} className={style.menu_item}>
                      <span>{speedLabel(Number(option.value), option.label)}</span>
                      <Menu.ItemIndicator checked={option.value === playbackRate.value} className={style.menu_check}>
                        ✓
                      </Menu.ItemIndicator>
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Content>
            </Menu.Root>
          )}
          {hasQuality && (
            <Menu.Root>
              <Menu.Trigger
                className={style.menu_item}
                render={(props) => (
                  <div {...props}>
                    <span>{t('video.quality')}</span>
                    <span className={style.menu_value}>{qualityLabel(quality.value, quality.selectedLabel)}</span>
                  </div>
                )}
              />
              <Menu.Content className={style.menu_content}>
                <Menu.Item className={style.menu_back}>
                  <span aria-hidden="true">←</span>
                  {t('status.back')}
                </Menu.Item>
                <Menu.RadioGroup value={quality.value} onValueChange={quality.setValue} aria-label={t('video.quality')}>
                  {qualityOptions.map((option) => (
                    <Menu.RadioItem key={option.value} value={option.value} disabled={option.disabled} className={style.menu_item}>
                      <span>{qualityLabel(option.value, option.label)}</span>
                      <Menu.ItemIndicator checked={option.value === quality.value} className={style.menu_check}>
                        ✓
                      </Menu.ItemIndicator>
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
              </Menu.Content>
            </Menu.Root>
          )}
        </Menu.Content>
      </Menu.Popup>
    </Menu.Root>
  )
}
