import alishbaLogo from "../assets/Alishbatech_logo_new-BOHFdH8x.png";

const AlishbaLogoMark = ({ className = "h-8 w-8" }) => (
  <img className={`${className} object-contain`} src={alishbaLogo} alt="AlishbaTech logo" />
);

export default AlishbaLogoMark;
