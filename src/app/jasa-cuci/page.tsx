import { SiteFooter, SiteHeader } from "@/components/site-header";
import JasaCuciContent from "./jasa-cuci-content";
import "../secondary.css";
import "../site-overrides.css";
import "../extra-overrides.css";

export default function JasaCuciPage() {
  return <main className="sh-sub-page"><SiteHeader active="/jasa-cuci" showBack={false}/><div className="sh-sub-content">
    <JasaCuciContent />
  </div><SiteFooter/></main>;
}
