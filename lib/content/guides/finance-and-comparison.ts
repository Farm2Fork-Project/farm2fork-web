import type { Article } from "../types";

export const FARMER_MICROFINANCE: Article = {
  slug: "farmer-microfinance-loans-pakistan-arhti-credit",
  title: "Farmer microfinance vs arhti credit in Pakistan: how growers finance a crop",
  metaTitle: "Farmer Microfinance vs Arhti Credit",
  description:
    "Compare arhti advances, bank agricultural loans and digital microfinance in Pakistan so smallholder farmers can weigh cost, speed and control.",
  category: "Farming",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  summary:
    "Smallholder farmers in Pakistan need working capital for seed, fertiliser, diesel and harvest labour months before a crop earns money. Most rely on informal advances from an arhti because they are fast, but those advances can tie the harvest to one buyer. Formal bank credit and digital microfinance offer alternatives with clearer repayment terms.",
  takeaways: [
    "Informal arhti advances are quick and rarely require heavy paperwork, but they often obligate the farmer to sell the harvest through that same commission agent.",
    "Formal agricultural loans from banks and microfinance institutions disclose mark-up, duration and repayment schedules in writing before disbursement.",
    "Keeping digital records of farm identity, crop listings and fulfilled orders helps farmers build a clearer profile when applying for formal credit.",
    "Farm2Fork does not lend money directly; it lets farmers submit applications to participating [financial partners](/for-financial-partners).",
  ],
  sections: [
    {
      id: "comparison",
      heading: "Comparing the three main ways farmers finance a crop",
      blocks: [
        {
          type: "table",
          caption: "Working-capital options available to Pakistani smallholder farmers",
          headers: ["Option", "Approval speed", "Typical requirement", "Effect on selling freedom"],
          rows: [
            ["Arhti (commission agent) advance", "Same day to a few days", "Existing mandi relationship and promise of crop delivery", "Usually ties harvest sale to that arhti and commission terms"],
            ["Bank agricultural loan", "Weeks to months", "Land or passbook documentation, CNIC and formal underwriting", "Farmer stays free to sell produce to any buyer"],
            ["Digital microfinance application", "Days to weeks (partner-dependent)", "CNIC, farm details, supporting documents and review", "Clear written schedule; harvest is not locked to a single mandi agent"],
          ],
        },
      ],
    },
    {
      id: "why-arhti-persists",
      heading: "Why informal arhti credit remains common",
      blocks: [
        {
          type: "p",
          text: "Speed and trust explain why informal credit dominates rural Pakistan. When urea prices rise or tube-well diesel runs short, a farmer cannot wait weeks for a branch committee. The arhti already knows the farmer's land and advances cash or inputs against the coming harvest.",
        },
        {
          type: "p",
          text: "The trade-off appears at harvest time. Once the crop is pledged, the farmer loses bargaining power over timing, grading and auction price, as explained in [middlemen in Pakistan's produce supply chain](/guides/middlemen-in-pakistan-produce-supply-chain). Hidden input mark-ups can further reduce net farm income.",
        },
      ],
    },
    {
      id: "prepare",
      heading: "How to prepare for formal or digital agricultural credit",
      blocks: [
        {
          type: "ul",
          items: [
            "**Keep identity and farm details current:** valid CNIC, exact city/province, farm location and crop calendar.",
            "**Separate farm spending from household cash:** note seed, fertiliser, irrigation, transport and labour costs per acre.",
            "**Maintain sales records:** digital order histories and [mandi rate benchmarks](/mandi-rates) show realistic seasonal cash flow.",
            "**Read the total repayment figure:** ask for the exact instalment dates and total PKR payable before signing.",
          ],
        },
      ],
    },
  ],
  faqs: [
    {
      q: "Why do many Pakistani farmers borrow from an arhti instead of a bank?",
      a: "Arhti advances are fast, local and require minimal paperwork during urgent sowing windows. Banks often require passbooks, collateral and multiple branch visits, which many smallholder and tenant farmers cannot complete quickly.",
    },
    {
      q: "Does taking a microfinance loan lock a farmer into one buyer?",
      a: "No. Unlike many informal mandi advances, formal and digital microfinance loans set a rupee repayment schedule rather than requiring delivery of the harvest to a single commission agent.",
    },
    {
      q: "How does Farm2Fork handle farmer loan applications?",
      a: "Farmers submit a loan request with amount, duration and supporting documents inside Farm2Fork. A participating financial partner reviews the farm record and records the approval, rejection or instalment payments. Farm2Fork itself is not a lender.",
    },
  ],
  sources: [
    {
      label: "State Bank of Pakistan — Agricultural Credit & Microfinance",
      url: "https://www.sbp.org.pk/acd/index.asp",
    },
    {
      label: "Pakistan Economic Survey 2024-25, Agriculture chapter (Finance Division)",
      url: "https://www.finance.gov.pk/survey/chapter_25/2_Agriculture.pdf",
    },
  ],
  related: ["middlemen-in-pakistan-produce-supply-chain", "how-farmers-sell-produce-online-pakistan"],
};

export const DIRECT_VS_MANDI: Article = {
  slug: "direct-farm-vs-sabzi-mandi-supermarket-pakistan",
  title: "Buying directly from a farm vs sabzi mandi vs supermarket in Pakistan",
  metaTitle: "Direct Farm vs Mandi vs Supermarket",
  description:
    "Compare buying fresh produce directly from a Pakistani farm, at a local sabzi mandi, or at a supermarket across price, freshness and origin.",
  category: "Buying",
  publishedAt: "2026-12-30",
  updatedAt: "2026-12-30",
  summary:
    "Households, restaurants and retailers in Pakistan generally buy fresh produce through three channels: directly from a farm, at a local sabzi mandi or pushcart, or from a supermarket. Each channel trades off price transparency, travel effort, grading consistency and proof of origin differently.",
  takeaways: [
    "Buying directly from a farm shows the farm name, grade and farm-gate price up front, with transport quoted separately before payment.",
    "A local sabzi mandi is often cheapest for bulk morning buyers who can inspect crates in person, though prices fluctuate hourly and origin is rarely recorded.",
    "Supermarkets offer fixed shelves and easy returns, but retail mark-ups cover rent, cooling, packaging and extra handling steps.",
    "Check official [sabzi mandi rates](/mandi-rates) before ordering in bulk so you can compare delivered direct prices fairly.",
  ],
  sections: [
    {
      id: "comparison",
      heading: "Side-by-side comparison for Pakistani buyers",
      blocks: [
        {
          type: "table",
          caption: "Direct farm ordering compared with sabzi mandi and supermarket shopping",
          headers: ["Factor", "Direct from farm (Farm2Fork)", "Local sabzi mandi", "Supermarket / online grocer"],
          rows: [
            ["Price transparency", "Farm-gate price, delivery fee and platform fee itemised before paying", "Negotiated or auctioned; changes hour by hour", "Fixed shelf price; wholesale mark-up not broken out"],
            ["Proof of origin", "Named farm, location, quality grade and QR ledger trail", "Usually anonymous once crates reach the auction floor", "Brand or supplier label; farm identity rarely shown"],
            ["Freshness & handling", "Picked for the order and handed directly to a transport partner", "Very fresh at dawn, but handled through multiple intermediaries", "Consistent cold display, though produce may sit longer in transit"],
            ["Minimum order & ease", "Best when buying weekly household baskets or restaurant quantities", "Requires early travel, cash and personal loading", "Easy single-item pickup or quick urban delivery"],
          ],
        },
      ],
    },
    {
      id: "when-direct",
      heading: "When direct-from-farm buying makes the most sense",
      blocks: [
        {
          type: "p",
          text: "Direct ordering works best when you order enough from one farm to spread the distance-based delivery fee over several kilograms—such as a weekly household crate, a restaurant's recurring staple order or a neighbourhood group buy. It also helps when you want to see which farm grew the produce and compare its [quality grade](/ai-tools).",
        },
      ],
    },
    {
      id: "when-other",
      heading: "When a mandi or supermarket is still the better choice",
      blocks: [
        {
          type: "ul",
          items: [
            "**Single urgent items:** if you only need half a kilo of coriander tonight, a local shop beats any scheduled farm dispatch.",
            "**Large mixed auction lots:** experienced mandi buyers purchasing dozens of crates from multiple districts at 5 a.m. can still negotiate strong bulk prices in person.",
            "**Imported or out-of-season goods:** direct farm marketplaces focus on local, in-season harvests; see the [seasonal produce calendar](/guides/seasonal-fruits-vegetables-pakistan-calendar).",
          ],
        },
      ],
    },
  ],
  faqs: [
    {
      q: "Is buying directly from a farmer always cheaper than a sabzi mandi?",
      a: "Not for every small item. Direct buying removes commission-agent mark-ups, so the produce price is often closer to farm-gate, but a distance-based delivery fee applies. Grouping items from one farm gives the best per-kilogram value.",
    },
    {
      q: "Why do supermarkets charge more for vegetables than the mandi?",
      a: "Supermarkets add store rent, refrigeration, packaging, staff, waste allowances and distributor margins on top of wholesale mandi prices.",
    },
    {
      q: "How can I verify that a direct order actually came from the listed farm?",
      a: "On Farm2Fork each order records the named farm, collection and delivery handoffs on a Hyperledger Fabric ledger. Scan the QR code on the order or open /trace to inspect the recorded journey, then compare it with the produce on delivery.",
    },
  ],
  sources: [
    {
      label: "Agriculture Marketing Information Service (AMIS Punjab)",
      url: "https://www.amis.pk/",
    },
    {
      label: "Pakistan Economic Survey 2024-25, Agriculture chapter (Finance Division)",
      url: "https://www.finance.gov.pk/survey/chapter_25/2_Agriculture.pdf",
    },
  ],
  related: ["buy-fresh-vegetables-directly-from-farmers-pakistan", "middlemen-in-pakistan-produce-supply-chain"],
};
