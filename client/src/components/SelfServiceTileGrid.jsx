import { useNavigate } from "react-router-dom";

const SelfServiceTileGrid = ({ title, tiles }) => {
  const navigate = useNavigate();

  return (
  <div className="min-h-[calc(100vh-160px)] bg-[#fbfaf7] px-4 py-5">
    <div className="mb-8 flex items-center justify-between border-b border-[#d7d2c8] bg-white px-4 py-3 shadow-sm">
      <h2 className="text-lg font-bold text-[#161616]">{title}</h2>
      <div className="flex items-center gap-3 text-sm font-semibold text-[#525252]">
        <span>1 of 3</span>
        <span>›</span>
        <span>⋮</span>
      </div>
    </div>

    <div className="mx-auto grid max-w-[1180px] gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {tiles.map(({ title: tileTitle, icon: Icon, details = [], accent = "text-[#2f8fc7]", badge, to, onClick }, index) => (
        <button
          key={`${tileTitle}-${index}`}
          className="relative flex h-[138px] flex-col items-center justify-start border border-[#9f9f9f] bg-white px-4 py-4 text-center shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition hover:border-[#2f5597] hover:shadow-md"
          onClick={() => (onClick ? onClick() : to ? navigate(to) : undefined)}
        >
          <p className="mb-3 text-sm font-bold text-[#161616]">{tileTitle}</p>
          <div className="grid h-14 w-14 place-items-center">
            <Icon size={48} strokeWidth={1.35} className={accent} />
          </div>
          {details.length > 0 && (
            <div className="mt-2 space-y-0.5 text-[11px] font-semibold leading-tight text-[#525252]">
              {details.map((item) => (
                <p key={item}>{item}</p>
              ))}
            </div>
          )}
          {badge && <span className="absolute bottom-3 right-3 text-sm font-bold text-[#c7352d]">{badge}</span>}
        </button>
      ))}
    </div>
  </div>
  );
};

export default SelfServiceTileGrid;
