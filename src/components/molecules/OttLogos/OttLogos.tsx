import { OttLogo, type OttService } from '@/components/atoms/OttLogo';
import styles from './OttLogos.module.css';

export interface OttLogosProps {
  services: OttService[];
}

export function OttLogos({ services }: OttLogosProps) {
  return (
    <span className={styles.logos}>
      {services.map((service) => (
        <OttLogo key={service} service={service} size="s" />
      ))}
    </span>
  );
}
