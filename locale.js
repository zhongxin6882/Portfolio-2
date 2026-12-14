/**
 * locale.js — 全站中英双语运行时替换引擎（i18n 核心）
 * 必须在每个页面的**最后一个**脚本位置加载，以便先由其他脚本注入动态内容。
 *
 * 工作原理：不做构建期替换，而是用 MutationObserver 持续监听 document.body 的文本节点，
 *          命中字典就把 nodeValue 原地换掉。因此 work.js / playground.js 动态生成的内容
 *          也能被自动翻译，无需额外接线。
 *
 * ⚠️ 三条最容易踩的规则：
 *   1. 新增词条必须写在 `const en=Object.assign(` 这一行**之前**——en 是当场从 zh 反转生成的。
 *   2. 字典键必须与 DOM 文本逐字符相等（仅忽略首尾空白与连续空格）。
 *   3. 被 <br> 分隔的文本是多个独立文本节点，必须分段建词条，不能整串一条。
 *
 * 只翻译文本节点，不翻译属性（alt / aria-label / title / placeholder 不受影响）。
 * 详细机制见仓库根目录 AGENTS.md 第 6 节。
 */
(() => {
  // ── 主字典：英文源文 → 中文译文。全站中文文案的唯一真源。
  // 键必须与 DOM 文本逐字符一致（仅忽略首尾空白与连续空格），含 ↗ · — 等符号。
  const zh = {
    'Theme':'主题', 'Gray':'灰色', 'Black':'黑色', 'White':'白色',

    'Visual Identity':'品牌视觉识别',
    'A visual identity system for Etern AI, covering the logo, color, typography, brand character and digital applications.':'Etern AI 品牌视觉识别系统，涵盖标志、色彩、字体、品牌角色和数字端应用。',

    'POP VISUAL STORIES':'波普视觉故事', 'Illustration & Brand Design':'插画与品牌设计',
    'A pop-art visual portfolio featuring illustration, brand identities, posters and campaign applications.':'波普风格视觉作品集，涵盖插画、品牌视觉、海报与活动应用。',
    'KUNLUN':'昆仑', 'Product Design':'产品设计',
    'A smart-city visual intelligence platform and its product design system.':'面向智慧城市的智能视图平台与产品设计系统。',
    'JINGWUTONG APP':'警务通 APP',
    'Mobile App':'移动应用',
    'Character IP':'角色 IP 设计',
    'A cyberpunk mechanical hound explored through character design, diverse perspectives and future-world scenes.':'以赛博朋克机械猎犬为主角，通过角色设定、多角度造型与未来场景展现 IP 世界。',
    'A mobile app design for police services, bringing information and workflows together in a clear interface.':'警务服务移动应用设计，通过清晰的界面整合信息与业务流程。',
    'SMART CITY VISION':'智慧天眼',
    'Data Visualization':'数据可视化',
    'A city IoT visualization dashboard for traffic management, urban operations, public safety, smart parks and retail.':'城市物联网可视化大屏，涵盖智慧交管、城市管理、城市安防、智慧园区和智慧商超。',
    'LOW-ALTITUDE DIGITAL TWIN':'低空数字孪生平台',
    'Digital Twin':'数字孪生',
    'A digital twin platform that brings low-altitude airspace, flight missions and drone operations together in one visual overview.':'通过数字孪生技术，将低空空域、飞行任务和无人机运行整合到统一的可视化平台。',

    'About — September Fifteen':'关于 — 九月十五','Playground — September Fifteen':'灵感实验室 — 九月十五','Contact — September Fifteen':'联系 — 九月十五','FROMANOTHER — Project Study':'FROMANOTHER — 项目案例',
    'SELECTED WORKS / 2026':'精选作品 / 2026','SEPTEMBER FIFTEEN / INTERACTION & VISUAL DESIGN':'九月十五 / 交互与视觉设计','copyright 2026':'版权所有 2026','home ↗':'首页 ↗','Menu':'菜单','→ WORK':'→ 作品','WORK':'作品','ABOUT':'关于','PLAYGROUND':'灵感实验室','CONTACT':'联系','Audio':'声音','Off —':'关闭 —','On —':'开启 —','Working globally':'远程工作','For inquiries':'商务合作','INDEPENDENT DESIGNER':'独立设计师','UI/UX & PRODUCT DESIGN':'UI/UX 与产品设计','AI · CYBERSECURITY · DIGITAL PRODUCTS':'人工智能 · 网络安全 · 数字产品','CONTACT / COLLABORATION':'联系 / 项目合作','DESIGN TEAMS':'设计团队','WORKING GLOBALLY · BEIJING':'远程工作 · 北京','ABOUT / 01':'关于 / 01','A LITTLE ABOUT ME':'关于我','SHAPING DIGITAL EXPERIENCES WITH':'塑造数字体验','CLARITY, INTENTION, CHARACTER':'清晰、有意图、有个性','& A GOOD HEART.':'以及一颗真诚的心。','DESIGNER · CREATIVE PARTNER · HUMAN':'设计师 · 创意伙伴 · 普通人','I work with digital agencies, design studios, startups and businesses around the world to turn meaningful ideas into thoughtful digital experiences.':'我与全球的数字机构、设计工作室、初创团队和企业合作，把有意义的想法转化为细致而有温度的数字体验。','YEARS OF MAKING':'从事网页设计','THINGS FOR THE WEB':'年','PROJECTS MADE':'合作完成','WITH GOOD PEOPLE':'个项目','A FEW THINGS':'关于我的','THAT MAKE ME, ME':'一些小事','Plant daddy · Arsenal since the Invincibles · Married to a beautiful knitter · Three cats call me dad · BlackBerry collector · Pool player':'植物爱好者 · 阿森纳球迷 · 与热爱编织的伴侣相伴 · 三只猫的家长 · 黑莓收藏者 · 台球爱好者','01 / RECOGNITION':'01 / 荣誉','Awards &':'奖项与','recognitions':'认可','Nominee (4)':'提名（4）','Nominee (3)':'提名（3）','Nominee (2) · Honoree (2)':'提名（2）· 获奖（2）','Nominee (4)':'提名（4）','Selected':'精选','02 / WHAT I DO':'02 / 服务内容','Good ideas,':'让好想法','made tangible':'成为现实','From the first big-picture thought to the last little detail, I help shape digital products with purpose.':'从整体构想到细节打磨，我帮助团队打造目标清晰的数字产品。','Digital art direction':'数字艺术指导','Website design':'网站设计','Application design':'应用设计','Interactive storytelling':'互动叙事','Motion & animation':'动态与动画','Design systems':'设计系统','User experience':'用户体验','03 / HOW I WORK':'03 / 工作方式','A1 — APPROACH':'A1 — 方法','Every project has its own':'每个项目都有自己的','personality, purpose and story.':'个性、目标与故事。','I don’t have a particular design style. I treat each project differently, translating its character into pixels through typography, imagery, interaction, strategy and brand elements — while keeping the main goal in focus.':'我没有固定的设计风格，而是根据每个项目的特点，通过字体、图像、交互、策略与品牌元素将其转化为数字体验，同时始终围绕核心目标展开。','04 / FROM FIRST THOUGHT TO LAUNCH':'04 / 从构想到上线','A considered process.':'细致的流程，','A better kind of':'更好的','together.':'协作方式。','Discovery':'需求梳理','Align on the brief, scope, budget and timeline.':'明确需求、范围、预算与时间安排。','One page first':'先做一个页面','Start with the homepage and establish a clear direction.':'从首页开始，确定清晰的设计方向。','Build the rest':'完成其他页面','Complete the remaining pages through thoughtful feedback and iteration.':'通过充分沟通与迭代完成其余页面。','Mobile matters':'重视移动端','Adapt and refine the experience for smaller screens.':'为小屏幕适配并优化体验。','Final review':'最终检查','Polish the details before development begins.':'开发前打磨每个细节。','Pixels to production':'从设计到上线','Stay close to development until the site looks, feels and performs as designed.':'持续跟进开发，确保网站的视觉、体验与表现符合设计预期。','Launch':'正式上线','Put it out into the world. Maybe celebrate a little.':'让作品与大家见面，也别忘了庆祝一下。','05 / GOOD COMPANY':'05 / 合作伙伴','Trusted by kind people':'感谢这些优秀伙伴','at':'的信任','good places.':'与支持。','AND MANY MORE':'以及更多伙伴','THANKS FOR MAKING IT THIS FAR':'感谢你看到这里','HAVE A GOOD ONE. SAY HI ↗':'祝你愉快，欢迎联系 ↗',
    'PLAYGROUND / 2026':'灵感实验室 / 2026','IDEAS · TESTS · HAPPY ACCIDENTS':'想法 · 试验 · 意外惊喜','EXPERIMENTS':'实验','AND COUNTING':'持续增加中','SCROLL TO EXPLORE':'向下滚动探索','AN OPEN SPACE FOR CURIOSITY':'为好奇心留一片空间','HAVE AN IDEA? LET’S TALK ↗':'有想法？聊一聊 ↗',
    'CONTACT / 2026':'联系 / 2026','A GOOD PLACE TO START':'从这里开始','COME SAY HI':'来打个招呼','DROP ME A LINE':'给我发消息','CLOSE':'关闭','THE PEOPLE BEHIND THE PIXELS':'像素背后的伙伴','DEVELOPMENT & RIVE':'开发与 Rive','ILLUSTRATION':'插画','TYPE':'字体','THANKS FOR STOPPING BY':'感谢来访','BACK TO PLAYGROUND ↗':'返回灵感实验室 ↗','Back to top':'回到顶部','Project gallery':'项目画廊','Gallery navigation':'画廊导航','Scroll ↓':'向下滚动 ↓','About':'项目简介','Role':'职责','Design Direction':'设计方向','Website Design':'网站设计','Launch':'上线时间','Apr 2026':'2026年4月','Recognition':'项目荣誉','Awwwards Site of the Day':'Awwwards 每日精选','Awwwards Site of the Month':'Awwwards 月度精选','Awwwards Site of the Month Nominee':'Awwwards 月度精选提名','CSS Design Awards Website of the Day':'CSS Design Awards 每日精选','CSSDA Website of the Month':'CSSDA 月度网站奖','CSSDA Website of the Day':'CSSDA 每日网站奖','Behance Feature':'Behance 精选','Good Design Awards · Best Awards':'Good Design Awards · Best Awards','FWA of the Day':'FWA 每日精选','Visit site →':'访问网站 →','Scroll':'滚动','Next project':'下一个项目'
  };
  Object.assign(zh,{
    'UI/UX DESIGNER':'UI/UX 设计师','PRODUCT DESIGNER':'产品设计师','B2B & B2C PRODUCTS':'B 端与 C 端产品','PC & MOBILE DESIGN':'PC 与移动端设计','TURNING COMPLEXITY INTO CLARITY':'把复杂问题变清晰','ALWAYS LEARNING...':'持续学习中……',
    'Work experience':'工作经历','Product design':'产品设计','Skills & tools':'技能与工具','Education':'教育经历','2016 — NOW':'2016 — 至今','Three product teams':'三段产品团队经历','Across different industries':'覆盖多个行业','B2B platforms':'B 端平台','B2C experiences':'C 端体验','PC, mobile & handheld':'PC、移动端与手持终端','Product strategy':'产品策略','UX flows & UI systems':'用户流程与 UI 体系','Visual storytelling':'视觉表达','Photoshop · Illustrator':'Photoshop · Illustrator','After Effects · Sketch':'After Effects · Sketch','C4D · Blender · HTML5':'C4D · Blender · HTML5',
    'ABOUT MY PRACTICE':'关于我的设计实践','DESIGNING DIGITAL PRODUCTS WITH':'设计数字产品，注重','CLARITY, STRUCTURE, AND HUMANITY':'清晰、结构与体验','— FROM FIRST FLOW TO FINAL PIXEL.':'—— 从流程到最终界面。','UI/UX DESIGNER · PRODUCT DESIGNER · 10 YEARS':'UI/UX 设计师 · 产品设计师 · 10 年经验',
    'I’m a UI/UX and product designer with experience across cybersecurity, AI, and mobile products. I turn complex requirements into clear product flows and visual systems, from early concepts through delivery.':'我是一名 UI/UX 与产品设计师，拥有网络安全、人工智能和移动产品设计经验，擅长将复杂需求转化为清晰的产品流程与视觉体系，并跟进从概念到落地的过程。',
    'YEARS IN UI/UX':'UI/UX 设计经验','AND PRODUCT DESIGN':'与产品设计','COMPANIES':'家公司','PRODUCT DESIGN TEAMS':'产品团队','PRODUCTS':'产品领域','AND PLATFORMS':'与平台','B2B platforms · City safety products · AI-enabled urban management · PC, mobile and handheld experiences':'B 端平台 · 城市安全产品 · AI 城市治理 · PC、移动端与手持终端体验',
    '01 / EXPERIENCE':'01 / 工作经历','Building products':'打造产品','with purpose':'创造价值','怡视科技 · AI products':'怡视科技 · AI 产品','2020.11 — NOW':'2020.11 — 至今','Interaction & visual designer':'交互与视觉设计师','PRODUCT DESIGN':'产品设计','奇安信 · Data products':'奇安信 · 数据产品','2017.04 — 2020.11':'2017.04 — 2020.11','Product UI designer · Data product team lead':'产品 UI 设计师 · 数据产品组长','PRODUCT UI':'产品 UI','华筑图文 · Mobile & desktop apps':'华筑图文 · 移动端与桌面应用','2016.01 — 2017.03':'2016.01 — 2017.03','UI designer':'UI 设计师','UI DESIGN':'UI 设计',
    '02 / WHAT I DO':'02 / 专业能力','From product thinking':'从产品思考','to polished UI':'到精细 UI','I connect user needs, product logic, and visual language to make useful, coherent digital experiences.':'我结合用户需求、产品逻辑与视觉语言，打造清晰、易用且一致的数字体验。','User flows':'用户流程','B2B product design':'B 端产品设计','B2C experience':'C 端体验','PC & mobile UI':'PC 与移动端 UI','Data visualization':'数据可视化','Motion & branding':'动效与品牌设计',
    '03 / HOW I WORK':'03 / 工作方式','FROM IDEA TO EXPERIENCE':'从构想到体验','Make complex products feel':'让复杂产品变得','clear, consistent, and human.':'清晰、一致且易用。','Start from the brief and user needs. Shape the information architecture and interaction flow, establish a visual direction, then refine the interface with product, engineering, and research partners.':'从需求和用户场景出发，梳理信息架构与交互流程，确立视觉方向，并与产品、研发和研究团队协作打磨界面。',
    '04 / DESIGN TOOLKIT':'04 / 设计方法','Strong fundamentals.':'扎实的设计基础，','Room to':'持续','experiment.':'探索。','Product definition':'产品定义','Translate business needs and user scenarios into a clear product structure.':'将业务需求和用户场景梳理为清晰的产品结构。','Interaction':'交互设计','Map user flows, states, and edge cases into usable experiences.':'将用户流程、状态和异常场景转化为易用体验。','Visual systems':'视觉体系','Build coherent components, design language, and product specifications.':'建立一致的组件、设计语言与产品规范。','Prototyping':'原型设计','Explore ideas quickly and communicate behavior before implementation.':'快速验证方案，并在开发前清晰表达交互行为。','Make complex operational information easier to understand.':'让复杂的运营信息更容易理解。','Extend the product language into motion and communication materials.':'将产品语言延伸到动效和宣传物料。','Photoshop, Illustrator, After Effects, Sketch, C4D, Blender, and HTML5.':'Photoshop、Illustrator、After Effects、Sketch、C4D、Blender 与 HTML5。',
    '05 / EDUCATION':'05 / 教育经历','Learning shapes':'学习塑造','how I design.':'我的设计方式。','NORTHEAST NORMAL UNIVERSITY':'东北师范大学','Fine Arts · Bachelor’s degree':'美术学 · 本科','2020.03 — 2022.06':'2020.03 — 2022.06','LET’S MAKE SOMETHING USEFUL ↗':'一起做出有用的产品 ↗'
  });
  Object.assign(zh,{
    'FOR THE CURIOUS':'为好奇心而设计','AND':'以及','EVER WONDERED':'好奇过','WHAT\'S GOING ON':'我的脑海中','INSIDE MY HEAD?':'藏着什么吗？','SCROLL TO EXPLORE ↓':'向下滚动探索 ↓'
  });
  // 项目画廊中文字段（en 由 zh 反向自动生成，中英可双向切换）
  Object.assign(zh,{
    'May 2019':'2019年5月',
    'Corporate':'企业',
    'Furniture':'家具',
    'July 2026':'2026年7月',
    'June 2025':'2025年6月',
    'Portfolio':'作品集',
    'April 2026':'2026年4月',
    'Blockchain':'区块链',
    'August 2022':'2022年8月',
    'August 2023':'2023年8月',
    'August 2024':'2024年8月',
    'Design Lead':'设计负责人',
    'Photography':'摄影',
    'Promotional':'宣传推广',
    'Art Director':'艺术总监',
    'January 2025':'2025年1月',
    'October 2022':'2022年10月',
    'October 2025':'2025年10月',
    'Art Direction':'艺术指导',
    'February 2022':'2022年2月',
    'February 2023':'2023年2月',
    'February 2025':'2025年2月',
    'November 2024':'2024年11月',
    'Webby Nominee':'Webby 提名',
    'Personal Brand':'个人品牌',
    'September 2019':'2019年9月',
    'September 2025':'2025年9月',
    'Agency & Studio':'机构与工作室',
    'Food & Beverage':'餐饮食品',
    'Venture Capital':'风险投资',
    'Behance UI Gallery':'Behance UI 精选',
    'FWA Site of the Day':'FWA 每日精选',
    'A bold digital ecosystem for the RLY network.':'为 RLY 网络构建的一套大胆的数字生态。',
    'An expressive presence for a creative studio.':'为一家创意工作室打造的、富有表现力的线上形象。',
    'The first creative studio website in the collection.':'本合集中第一个创意工作室网站。',
    'A minimal Scandinavian-inspired furniture experience.':'一次受北欧风格启发的极简家具体验。',
    'A bespoke digital experience for a Melbourne-based studio.':'为墨尔本一家工作室量身定制的数字体验。',
    'A new home for the moving work of type designer Mat Voyce.':'为字体设计师 Mat Voyce 的动态字体作品打造的新家。',
    'A colorful new digital identity for a German ice cream brand.':'为一家德国冰淇淋品牌打造的全新数字形象，明快而有食欲。',
    'A playful digital experience for an interior and brand studio.':'为一家室内与品牌工作室打造的、带玩心的数字体验。',
    'A delicious digital expression of Serious Business’s new brand.':'把 Serious Business 的全新品牌，做成一次有滋有味的数字表达。',
    'A distinctive website for ASCon that stays clean and professional.':'为 ASCon 打造的网站，辨识度鲜明，同时保持干净与专业。',
    'An experimental portfolio with expressive typography and interaction.':'一部以张扬的字体排印与交互构成的实验性作品集。',
    'A portfolio that brings a photographer’s vision and personality into pixels.':'一部把摄影师的视角与个性翻译成像素的作品集。',
    'A bold experience balancing Scandinavian aesthetics and editorial typography.':'一次在北欧美学与编辑式字体排印之间取得平衡的大胆尝试。',
    'A clean, confident identity that stands apart from traditional venture capital.':'一套干净而自信的品牌形象，与传统风险投资的固有气质拉开距离。',
    'Translated Thai-born founder Nara’s vision for her young UX studio into a digital experience.':'把泰裔创始人 Nara 对这家年轻 UX 工作室的设想，落成了一次可感知的数字体验。',
    'Working with the talented team at Uncommon Studio to reshape entrepreneur Mark Woodland’s digital presence.':'与 Uncommon Studio 的团队并肩合作，重塑企业家 Mark Woodland 的线上形象。',
    'A fresh website for the creative agency fromanother, founded by two artists I’ve long admired, Vicki and Robin.':'为创意机构 fromanother 打造的全新网站。这家机构由我仰慕已久的两位艺术家 Vicki 与 Robin 创立。',
    'Teamed up with the Serious Business agency to build a new website for Iventions, an event agency based in Barcelona.':'与 Serious Business 机构合作，为巴塞罗那的活动公司 Iventions 搭建全新网站。',
    'A website for Won J. You, a veteran designer and professor focused on training the next generation through coaching, education, and mentorship.':'为资深设计师兼教授 Won J. You 打造的网站，其长期通过指导、教学与带教培养下一代设计人才。',
    'I’ve been following Vicki Dang and Robin Mahieux for a long time, so it was a great opportunity to redesign their studio’s site. The challenge was taking their unique, abstract branding and turning it into a smooth, seamless experience. Every part of the site, from the layout and text animation to the page transitions and hover effects, was carefully chosen to really match their personality.':'我关注 Vicki Dang 和 Robin Mahieux 已经很久了，因此能重新设计他们工作室的网站，对我而言是一次难得的机会。难点在于把他们独特而抽象的品牌语言，转化成流畅、连贯的体验。从版面布局、文字动画，到页面转场与悬停反馈，网站的每一个细节都经过反复推敲，只为真正贴合他们的气质。'
  });
  // ── 反向字典：由 zh 当场反转生成（中 → 英），再用第二个参数做显式覆盖。
  // 显式覆盖用于「源文本来就是中文」的条目（如 about/index.html），这类无法靠反转得到。
  // ⚠️ 所有新增的 Object.assign(zh,{...}) 块必须写在这一行**之前**，否则切回英文时不生效。
  // about/index.html 接入 i18n 后补充的词条（源文为英文，正向翻译）
  Object.assign(zh,{
    'View project →':'查看项目 →',
    'Selected work':'精选作品',
    'View next →':'查看下一个 →',
    '’25 showreel ▶':'’25 作品集锦 ▶',
    'WHAT’S GOING ON':'我的脑海中',
    'Working China beijing':'工作于中国北京',
    'BACK TO WORK ↗':'返回作品 ↗',
    'UI/UX Design':'UI/UX 设计',
    'Interaction Design':'交互设计',
    'Visual Design':'视觉设计',
    'Product Design':'产品设计',
    'Design System':'设计系统',
    'AI Product Design':'AI 产品设计',
    'DESIGN / IDEAS':'设计 / 想法',
    '2020 — NOW':'2020 — 至今'
  });
  Object.assign(zh,{
    'comes say Hi':'来打个招呼', 'Work':'作品', 'About':'关于', 'Playground':'灵感实验室', 'Contact':'联系',
    'Subscribe':'订阅', 'SOCIAL':'社交平台', 'Privacy Policy':'隐私政策', '2026 Made In CENTER ©':'2026 CENTER 出品 ©',
    'Contact — CENTER':'联系 — CENTER'
  });
  const en=Object.assign(Object.fromEntries(Object.entries(zh).map(([english,chinese])=>[chinese,english])),{
    '设计数字产品，坚持':'Design digital products with intention,','清晰、结构与人本体验':'clarity, structure, and a human touch','——从用户流程到最终界面。':'— from first user flow to final pixel.','设计工具':'Tools',
    // about/index.html 的中文源文 → 英文（该页文案是中文写死的，反转字典覆盖不到）
    '关闭 ×':'Close ×',
    '点击探索灵感':'Click to explore ideas',
    '九月十五':'September Fifteen',
    '我是一名专注于交互与视觉设计的设计师，':'I am a designer focused on interaction and visual design.',
    '热爱通过设计解决真实问题，让复杂的产品变得简单、易用且有温度。':'I love solving real problems through design — making complex products simple, usable and humane.',
    '从用户需求出发，结合商业目标与技术实现，持续探索更好的数字产品体验。':'Starting from user needs and balancing business goals with technical feasibility, I keep exploring better digital product experiences.',
    '怡视科技':'Yishi Technology',
    '负责 AI 产品的交互与视觉设计，构建清晰一致的产品体验。':'Led interaction and visual design for AI products, building clear and consistent experiences.',
    '奇安信':'Qi An Xin',
    '产品 UI 设计师':'Product UI Designer',
    '参与网络安全数据产品设计，担任数据产品组长。':'Designed cybersecurity data products and led the data product team.',
    '华筑图文':'Huazhu Graphics',
    '负责移动端与桌面应用的界面设计。':'Designed interfaces for mobile and desktop applications.',
    '专业技能':'Skills',
    '联系方式':'Contact',
    '查看作品':'View Work',
    '想法、试验与未完的灵感。':'Ideas, experiments and unfinished inspirations.',
    '为好奇心留一点空间。':'A little room for curiosity.'
  });
  // ── <title> 专用映射：标题与普通文本节点分开处理，避免被 observer 二次改写。
  const enTitles = new Map([
    ['About — September Fifteen','About — September Fifteen'],['Playground — September Fifteen','Playground — September Fifteen'],['Contact — September Fifteen','Contact — September Fifteen'],['FROMANOTHER — Project Study','FROMANOTHER — Project Study']
  ]);
  const stored=[];
  const sourceText=new WeakMap();
  const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walk.nextNode()){
    const node=walk.currentNode;
    if(node.parentElement?.closest('script,style,.language-toggle,.project-language-pair,.page-transition')) continue;
    stored.push([node,node.nodeValue]);
    sourceText.set(node,node.nodeValue);
  }
  const toggle=document.querySelector('.language-toggle');
  const bilingual=[...document.querySelectorAll('[data-en]')].map(element=>({element,zh:element.innerHTML,en:element.dataset.en}));
  const bilingualElements=new WeakSet(bilingual.map(item=>item.element));
  // ── 语言状态解析：优先读「本页专属」记忆（body 的 data-language-key），
  // 否则读全站共享的 localStorage['jiuyueshiwu-language']，最终兜底 'en'。
  // ⚠️ 目前只有 index.html 设了 data-default-language="zh"，其余页面首屏是英文。
  const pageLanguageKey=document.body.dataset.languageKey;
  const pageDefaultLanguage=document.body.dataset.defaultLanguage||'en';
  let language=(pageLanguageKey&&localStorage.getItem(pageLanguageKey))||(pageLanguageKey?pageDefaultLanguage:localStorage.getItem('jiuyueshiwu-language'))||'en';
  function apply(lang){
    language=lang;
    for(const item of bilingual) item.element.innerHTML=lang==='en'?item.en:item.zh;
    for(const [node,original] of stored){
      const current=sourceText.get(node)??original;
      const trimmed=current.trim().replace(/\s+/g,' ');
      if(!trimmed) continue;
      const translated=lang==='zh'?zh[trimmed]:en[trimmed];
      if(translated!==undefined && translated!==null){
        const start=current.match(/^\s*/)?.[0]||'';
        const end=current.match(/\s*$/)?.[0]||'';
        node.nodeValue=start+translated+end;
      } else node.nodeValue=current;
    }
    document.documentElement.lang=lang==='zh'?'zh-CN':'en';
    const currentTitle=document.documentElement.dataset.enTitle||document.title;
    if(!document.documentElement.dataset.enTitle) document.documentElement.dataset.enTitle=currentTitle;
    const baseTitle=document.documentElement.dataset.enTitle;
    document.title=lang==='zh'?(zh[baseTitle]||baseTitle):(en[baseTitle]||baseTitle);
    if(toggle){toggle.textContent=lang==='zh'?'EN':'中文';toggle.setAttribute('aria-label',lang==='zh'?'Switch to English':'切换到中文');toggle.setAttribute('aria-pressed',String(lang==='zh'));}
    if(pageLanguageKey) localStorage.setItem(pageLanguageKey,lang);
    else localStorage.setItem('jiuyueshiwu-language',lang);
  }
  // ── 替换引擎：监听 subtree + characterData + childList。
  // 每个文本节点先 trim 并压缩连续空格再查字典；命中则把原文存进 sourceText / stored 以便还原，
  // 然后原地改写 nodeValue（保留原有的首尾空白）。动态插入的节点由 childList 分支捕获，
  // 所以 work.js / playground.js 生成的卡片无需额外接线即可被翻译。
  function registerBilingual(root){
    const candidates=[];
    if(root?.nodeType===Node.ELEMENT_NODE && root.matches('[data-en]')) candidates.push(root);
    root?.querySelectorAll?.('[data-en]').forEach(element=>candidates.push(element));
    for(const element of candidates){
      if(bilingualElements.has(element)) continue;
      bilingualElements.add(element);
      const item={element,zh:element.innerHTML,en:element.dataset.en};
      bilingual.push(item);
      element.innerHTML=language==='en'?item.en:item.zh;
    }
  }
  function registerDynamicText(node){
    if(node.parentElement?.closest('script,style,.language-toggle,.project-language-pair,.page-transition')) return;
    const raw=node.nodeValue||'', value=raw.trim().replace(/\s+/g,' ');
    if(zh[value]===undefined && en[value]===undefined) return;
    if(!sourceText.has(node)){sourceText.set(node,raw);stored.push([node,raw]);}
    const translated=language==='zh'?zh[value]:en[value];
    if(translated!==undefined){const start=raw.match(/^\s*/)?.[0]||'', end=raw.match(/\s*$/)?.[0]||'';node.nodeValue=start+translated+end;}
  }
  const textObserver=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==='characterData'){
        const node=record.target, original=sourceText.get(node);
        if(original!==undefined){
          const key=original.trim().replace(/\s+/g,' '), expected=language==='zh'?zh[key]:en[key];
          if(node.nodeValue.trim().replace(/\s+/g,' ')===(expected??key)) continue;
          sourceText.delete(node);
        }
        registerDynamicText(node);
      } else for(const added of record.addedNodes){
        if(added.nodeType===Node.TEXT_NODE) registerDynamicText(added);
        else if(added.nodeType===Node.ELEMENT_NODE){
          registerBilingual(added);
          const walk=document.createTreeWalker(added,NodeFilter.SHOW_TEXT);
          while(walk.nextNode()) registerDynamicText(walk.currentNode);
        }
      }
    }
  });
  // Keep observing the body: route transitions insert cached/new page trees without reloading this runtime.
  textObserver.observe(document.body,{subtree:true,characterData:true,childList:true});
  window.addEventListener('portfolio:routechange',()=>{
    registerBilingual(document.body);
    const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walk.nextNode()) registerDynamicText(walk.currentNode);
    apply(language);
  });
  // ── 语言切换按钮 .language-toggle：点击后中英翻转，更新按钮文字与 aria-pressed，并持久化。
  if(toggle) toggle.addEventListener('click',()=>apply(language==='en'?'zh':'en'));
  apply(language);
})();
