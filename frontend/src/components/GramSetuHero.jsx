import { ArrowRight, Check } from "lucide-react";
import { Link } from "react-router-dom";

const features = [
  "Every piece handmade",
  "Fair pay to makers",
  "Straight from the village",
];

function ArtisanIllustration({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 680 500"
      role="img"
      aria-label="Village woman artisan shaping a clay pot"
      preserveAspectRatio="xMidYMax meet"
    >
      <circle cx="340" cy="270" r="262" fill="none" stroke="#F6E7C8" strokeWidth="5" opacity="0.5" />
      <circle cx="340" cy="270" r="236" fill="none" stroke="#D9673E" strokeWidth="16" />
      <circle cx="340" cy="270" r="208" fill="#F2A93B" />
      <g fill="#E08F26">
        {[
          [200, 140], [222, 118], [250, 102], [282, 92], [316, 86],
          [350, 86], [384, 90], [416, 100], [446, 116], [472, 138],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="4" />
        ))}
      </g>

      <rect x="0" y="440" width="680" height="60" fill="#0E3222" />
      <ellipse cx="350" cy="446" rx="290" ry="22" fill="#1E5A3E" />
      <rect x="168" y="362" width="90" height="16" rx="4" fill="#6B4430" />
      <rect x="178" y="378" width="10" height="62" fill="#4A2E20" />
      <rect x="238" y="378" width="10" height="62" fill="#4A2E20" />

      <ellipse cx="384" cy="438" rx="94" ry="18" fill="#4A2E20" />
      <rect x="372" y="400" width="24" height="38" fill="#4A2E20" />
      <ellipse cx="384" cy="401" rx="86" ry="16" fill="#6B4430" />
      <ellipse cx="384" cy="398" rx="86" ry="13" fill="#845539" />

      <polyline
        points="280,248 320,300 350,320"
        fill="none"
        stroke="#74492F"
        strokeWidth="15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="352" cy="320" r="9" fill="#74492F" />

      <path d="M220 236 Q252 222 286 238 L294 312 Q256 324 214 314 Z" fill="#1F8A7A" />
      <path d="M232 236 L290 312" stroke="#F2A93B" strokeWidth="8" fill="none" />
      <path d="M214 300 Q208 372 232 372 L332 372 Q346 372 344 356 L338 330 Q300 318 262 306 Z" fill="#1F8A7A" />
      <path d="M302 360 L340 352 L334 436 L306 436 Z" fill="#1F8A7A" />
      <rect x="304" y="426" width="32" height="9" fill="#F2A93B" />
      <ellipse cx="330" cy="441" rx="17" ry="6" fill="#8A5A3C" />

      <rect x="246" y="212" width="16" height="22" fill="#8A5A3C" />
      <circle cx="246" cy="186" r="31" fill="#1A1410" />
      <circle cx="222" cy="176" r="16" fill="#1A1410" />
      <circle cx="214" cy="164" r="6" fill="#F6E7C8" />
      <circle cx="224" cy="161" r="5" fill="#F2A93B" />
      <circle cx="256" cy="194" r="27" fill="#8A5A3C" />
      <path d="M232 178 Q248 160 276 170 Q262 166 246 176 Z" fill="#1A1410" />
      <circle cx="270" cy="192" r="2.6" fill="#1A1410" />
      <circle cx="279" cy="181" r="2.2" fill="#D9673E" />
      <path d="M272 206 Q277 208 281 205" stroke="#5A3826" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="248" cy="212" r="3.5" fill="#F2A93B" />

      <path d="M349 397 C326 372 322 340 349 322 C358 316 360 308 354 300 L414 300 C408 308 410 316 419 322 C446 340 442 372 419 397 Z" fill="#C8643B" />
      <ellipse cx="384" cy="300" rx="30" ry="6" fill="#9E4A28" />
      <path d="M356 336 C348 351 350 369 360 385" stroke="#E08A5E" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M358 352 Q384 360 412 352" stroke="#A9522F" strokeWidth="2" fill="none" />

      <polyline
        points="264,252 302,318 350,350"
        fill="none"
        stroke="#8A5A3C"
        strokeWidth="17"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line x1="320" y1="326" x2="326" y2="342" stroke="#F2A93B" strokeWidth="5" strokeLinecap="round" />
      <line x1="328" y1="330" x2="334" y2="346" stroke="#D9673E" strokeWidth="5" strokeLinecap="round" />
      <circle cx="352" cy="350" r="10" fill="#8A5A3C" />

      <path d="M118 442 Q140 456 162 442 Z" fill="#C8643B" />
      <path d="M140 440 Q131 426 140 410 Q149 426 140 440 Z" fill="#FFD58A" />

      <circle cx="530" cy="404" r="36" fill="#B8552F" />
      <rect x="519" y="350" width="22" height="26" fill="#B8552F" />
      <ellipse cx="530" cy="350" rx="15" ry="4.5" fill="#8E3F22" />
      <rect x="506" y="436" width="48" height="6" rx="3" fill="#8E3F22" />
      <g fill="#F6E7C8">
        {[
          [502, 400], [514, 404], [526, 406], [538, 406], [550, 404], [561, 400],
        ].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3" />
        ))}
      </g>

      <path d="M572 442 Q566 412 600 406 L636 406 Q670 412 664 442 Z" fill="#D9873E" />
      <ellipse cx="618" cy="406" rx="46" ry="6" fill="#A9612A" />
      <polyline
        points="580,422 590,430 600,422 610,430 620,422 630,430 640,422 650,430 658,423"
        stroke="#14432F"
        strokeWidth="3"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GramSetuHero() {
  return (
    <section
      aria-label="GramSetu handmade products from village artisans"
      className="w-full overflow-hidden bg-[#14432F]"
    >
      <div className="mx-auto flex max-w-[1680px] flex-col items-stretch lg:min-h-[500px] lg:flex-row">
        <div className="flex justify-center lg:w-[43%] lg:shrink-0 lg:items-end">
          <ArtisanIllustration className="block h-auto w-full max-w-[560px] lg:max-w-none" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start justify-center px-6 pb-10 pt-6 sm:px-10 lg:py-8 lg:pl-8 lg:pr-20">
          <span className="inline-flex items-center gap-2.5 rounded-full border border-[#F6E7C8]/40 px-4 py-1.5 text-[15px] font-medium tracking-[0.02em] text-[#F6E7C8]">
            <strong lang="or" className="text-lg font-bold">
              ଗ୍ରାମସେତୁ
            </strong>
            <span aria-hidden="true" className="opacity-60">·</span>
            <span lang="hi" className="text-[17px]">
              गाँव से आप तक
            </span>
          </span>

          <h1
            lang="or"
            className="mt-[18px] text-[36px] font-extrabold leading-[1.25] text-[#FFF8EC] sm:text-[46px] lg:text-[58px]"
          >
            ଗାଁରେ ହାତରେ ତିଆରି,
            <br />
            <span className="text-[#F2A93B]">ସବୁ ଘରର ପ୍ରିୟ।</span>
          </h1>

          <p className="mt-4 max-w-[820px] text-lg leading-[1.45] text-[#D7E9DE] lg:text-xl">
            Pottery, handloom, bamboo and dokra — straight from the hands that make them.
          </p>

          <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-2 text-[15px] text-[#B8D6C5]">
            {features.map((label) => (
              <li key={label} className="inline-flex items-center gap-2">
                <Check size={18} strokeWidth={2.4} className="text-[#F2A93B]" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export default GramSetuHero;
