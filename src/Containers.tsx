import { useState, type MouseEvent } from 'react';
import {
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Boxes,
  Captions,
  ChevronRight,
  Clapperboard,
  Disc3,
  Film,
  Plus,
  Radar,
  Settings2,
  Tv,
  Trash2,
} from 'lucide-react';
import { safeUrl } from './lib/api';
import { t } from './lib/i18n';
import { updateState } from './lib/store';
import { CONTAINER_SERVICES, type ContainerService, type ContainerUrls } from './lib/types';
import { Modal } from './Modal';

const services = {
  Sonarr: { icon: Tv, category: () => t('电视剧') },
  Radarr: { icon: Clapperboard, category: () => t('电影') },
  Lidarr: { icon: AudioLines, category: () => t('音乐') },
  Bazarr: { icon: Captions, category: () => t('字幕') },
  Prowlarr: { icon: Radar, category: () => t('索引器') },
  Readarr: { icon: BookOpen, category: () => t('图书 · 旧版') },
  Whisparr: { icon: Film, category: () => t('成人视频') },
  Tdarr: { icon: Disc3, category: () => t('转码') },
};

interface Props {
  urls: ContainerUrls;
  onEdit: (service: ContainerService) => void;
}

export function ContainerOverview({ urls, onEdit }: Props) {
  return (
    <section aria-labelledby="services-title" className="service-overview">
      <div className="section-heading">
        <h2 id="services-title">{t('*arr 服务')}</h2>
        <span>{t('{n} 个服务', { n: CONTAINER_SERVICES.length })}</span>
      </div>
      <div className="service-grid">
        {CONTAINER_SERVICES.map((name) => {
          const { icon: Icon, category } = services[name];
          return (
            <button
              type="button"
              key={name}
              className="service-tile"
              onClick={() => onEdit(name)}
              aria-label={t('配置 {name}', { name })}
            >
              <span className="service-icon">
                <Icon size={23} strokeWidth={1.6} />
              </span>
              <span>
                <strong>{name}</strong>
                <small>{category()}</small>
              </span>
              {urls[name] ? (
                <Settings2 className="tile-action" size={15} />
              ) : (
                <Plus className="tile-action" size={15} />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function ContainerPanel({
  urls,
  onEdit,
  onOpen,
  target,
}: Props & {
  onOpen: (e: MouseEvent<HTMLAnchorElement>, url: string) => void;
  target: string;
}) {
  const configured = CONTAINER_SERVICES.filter((name) => urls[name]);
  const nextService = CONTAINER_SERVICES.find((name) => !urls[name]);
  return (
    <section className="container-panel" aria-labelledby="container-title">
      <div className="container-heading">
        <Boxes size={28} strokeWidth={1.5} />
        <h2 id="container-title">{t('容器')}</h2>
      </div>
      <div className="container-count">
        <strong>{String(configured.length).padStart(2, '0')}</strong>
        <span>{t('已配置')}</span>
      </div>
      {configured.length ? (
        <ul>
          {configured.map((name) => {
            const url = urls[name]!;
            return (
              <li key={name}>
                <a
                  href={url}
                  rel="noopener noreferrer"
                  target={target}
                  onClick={(e) => onOpen(e, url)}
                >
                  <span>
                    <strong>{name}</strong>
                    <small>{new URL(url).host}</small>
                  </span>
                  <ArrowUpRight size={16} />
                </a>
                <button
                  type="button"
                  aria-label={t('编辑 {name}', { name })}
                  onClick={() => onEdit(name)}
                >
                  <Settings2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p>{t('从服务概览中选择应用，添加容器的网页地址。')}</p>
      )}
      {nextService && (
        <button type="button" className="add-container" onClick={() => onEdit(nextService)}>
          <Plus size={16} />
          {t('添加容器')}
          <ChevronRight size={14} />
        </button>
      )}
    </section>
  );
}

export function ContainerEditor({
  initial,
  urls,
  onClose,
}: {
  initial: ContainerService;
  urls: ContainerUrls;
  onClose: () => void;
}) {
  const [service, setService] = useState(initial);
  const [address, setAddress] = useState(urls[initial] ?? '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(remove = false) {
    const url = safeUrl(address.trim());
    if (!remove && !url) {
      setError(t('请输入有效的 HTTP / HTTPS 网址。'));
      return;
    }
    setBusy(true);
    try {
      await updateState((state) => {
        const containers = { ...state.containers };
        if (remove) delete containers[service];
        else if (url) containers[service] = url;
        return { ...state, containers };
      });
      onClose();
    } catch {
      setError(t('保存失败，请重试。'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={t('配置容器')} onClose={onClose}>
      <form
        className="link-form"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="field-label">
          {t('服务')}
          <select
            value={service}
            onChange={(e) => {
              const next = e.target.value as ContainerService;
              setService(next);
              setAddress(urls[next] ?? '');
              setError('');
            }}
          >
            {CONTAINER_SERVICES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="field-label">
          {t('容器网址')}
          <input
            autoFocus
            type="url"
            required
            maxLength={2048}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="https://media.example.org"
          />
        </label>
        {error && (
          <p className="feedback error" role="alert">
            {error}
          </p>
        )}
        <footer className="modal-footer">
          {urls[service] && (
            <button
              className="text-button danger"
              type="button"
              disabled={busy}
              onClick={() => void save(true)}
            >
              <Trash2 size={15} />
              {t('移除地址')}
            </button>
          )}
          <button className="button primary" disabled={busy} type="submit">
            {t('保存地址')}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
