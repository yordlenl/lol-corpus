// 韓文外來語對照表（人工核對過）：韓文 → 原文。只收音譯的外來語和專有名詞，固有詞、漢字詞不放。
// 候選是用「同一段官方英文裡發音最像的字」找出來的，再逐詞看過。
// 寫法：韓文 原文，一組之間用兩個空白或換行隔開；詞組裡的空白寫成 _。
//   前面有 ? 的是容易和一般詞撞在一起的（오라＝靈氣，也是「過來」），只有同一段官方英文裡真的有那個字才標。
//   一個字的詞（팀、룬…）一律當成有 ? 。
// 英雄名不在這裡，直接用官方英文名。要補字就加在這裡，再執行 npm run data。

const WORDS = `
아이콘 icon  챔피언십 championship  월드_챔피언십 World_Championship  월드컵 World_Cup  월드 world  루비 ruby  에메랄드 emerald  사파이어 sapphire  이벤트 event
챔피언 champion  와드 ward  크로마 chroma  스킬 skill  프레스티지 Prestige  하이_눈 High_Noon  게임 game  프로젝트 project  스플릿 split
마스터스 Masters  마스터 master  파티 party  스킨 skin  그루브 groove  레벨 level  골드 gold  일러스트 illustration  아쿠아마린 aquamarine  터키석 turquoise
파이터 fighter  소울 soul  플레이어 player  플레이 play  플래티넘 platinum  다이아몬드 diamond  포로 poro  오디세이 odyssey  아르카나 arcana  카페 cafe
실버 silver  브론즈 bronze  에디션 edition  그랜드 grand  펜타킬 pentakill  쿼드라킬 quadra_kill  트리플킬 triple_kill  페리도트 peridot  갤럭시 galaxy
유닛 unit  펄스 pulse  미니언 minion  ?미니 mini  아케이드 arcade  모드 mode  더블 double  몬스터 monster  서머 summer  보스 boss  스테이지 stage  포인트 point
스토어 store  펭구 Pengu  샌드스톤 sandstone  올스타 all-star  에너지 energy  아이언 iron  ?오브 of  레전드 legend  마나 mana  슈퍼 super  스프링 spring
프로그램 program  사이버네틱 cybernetic  사이버 cyber  아이템 item  코스프레 cosplay  네온 neon  오메가 omega  로봇 robot  패션쇼 fashion_show  패션 fashion  스타일리스트 stylist  스타일링 styling  스타일 style
파자마 pajama  리그_오브_레전드 League_of_Legends  리그 league  오픈 open  프라임 prime  클래식 classic  치즈 cheese  블루 blue  피자 pizza  페트리사이트 petricite
리믹스 remix  디스코 disco  리포지드 reforged  산타 Santa  해로윙 Harrowing  정글 jungle  스타 star  우르프 URF  하이퍼 hyper  트로피 trophy  항저우 Hangzhou
이지스 aegis  프레임 frame  액트 act  클럽 club  제로 zero  퍼플 purple  펀치 punch  ?프로 pro  시스템 system  미사일 missile  치킨 chicken  프로레슬러 pro_wrestler  레슬러 wrestler  레슬링 wrestling
마카오 Macao  드림팀 dream_team  ?드림 dream  카드 card  로켓걸 Rocket_Girl  로켓 rocket  셰프 chef  헤일로 halo  업데이트 update  코드 code  아레나 arena  그래픽 graphic
메탈 metal  그린 green  리프트바운드 Riftbound  리프트 rift  지네틱 G-NETIC  ?퍼그 pug  소스 sauce  파스타 pasta  글라스크 Glasc  나고야 Nagoya  엘프 elf  발키리 valkyrie  패턴 pattern  레이디 lady
다르킨 darkin  마그마 magma  웰시 Welsh  무에타이 Muay_Thai  사이트 site  ?데이 day  ?베타 beta  토큰 token  데뷔 debut  밴드 band  포츈 fortune  내셔 Nashor  업그레이드 upgrade  블록 block
프라이드_치킨 fried_chicken  ?프라이드 pride  좀비 zombie  캔디 candy  볼링 bowling  캠프 camp  ?서버 server  밸런타인 Valentine  라이벌즈 rivals  라이벌 rival  멤버 member  부메랑 boomerang  플라즈마 plasma  아발론 Avalon
드래곤 dragon  퀘스트 quest  에테르 aether  에이스 ace  리베로 libero  두리안 durian  ?비트 beat  파트너 partner  토너먼트 tournament  리더 leader  메가 mega  프리즘 prism  카니발 carnival
바빌론 Babylon  ?오라 aura  에픽 epic  서포터 supporter  건틀릿 gauntlet  ?베일 veil  케이크 cake  스파게티 spaghetti  ?미드 mid  인비테이셔널 invitational  비스킷 biscuit  하트 heart  채널 channel
파워 power  ?마이크 mic  ?히트곡 hit  ?히트 hit  라스베이거스 Las_Vegas  베이거스 Vegas  베가스 Vegas  드롭 drop  드랍 drop  듀오 duo  퍼스트 first  스탠드 stand  알파 alpha  브라질 Brazil  랜턴 lantern  라이엇 Riot
보컬 vocal  ?미터 meter  해머 hammer  캐논 cannon  팡파르 fanfare  어시스트 assist  록스타 rockstar  닌자 ninja  유럽 Europe  펭귄 penguin  리본 ribbon  피규어 figure  소셜 social  레이저 laser
르네상스 Renaissance  마스코트 mascot  롤플레잉 role-playing  머큐리 mercury  만트라 mantra  모델 model  쿠거 cougar  골렘 golem  히드라 hydra  레드카드 red_card  레드 red  퀘이사 quasar  픽셀 pixel
코코아 cocoa  쿠키 cookie  ?믹스 mix  점프 jump  ?베이스 bass  프로토타입 prototype  라틴 Latin  그룹 group  튜토리얼 tutorial  온라인 online  프리미엄 premium  아티스트 artist  바나나 banana
크롬 chrome  ?볼트 bolt  아틀란티스 Atlantis  솔로 solo  프로듀서 producer  사운드 sound  프로그래밍 programming  액션 action  유나이티드 United  헤비메탈 heavy_metal  언데드 undead
언더월드 underworld  프리스타일 freestyle  슬레이어 slayer  리듬감 rhythm  리듬 rhythm  이터늄 eternum  코어 core  라인 line  ?로드 road  차트 chart  로맨스 romance  술탄 sultan  툰드라 tundra
이미지 image  해커 hacker  헤드샷 headshot  라브리스 labrys  마우스 mouse  데이지 Daisy  엑소수트 exosuit  슈트 suit  ?수트 suit  미노타우로스 minotaur  하프 harp  탱커 tanker  탱크 tank  주스 juice  왈츠 waltz
펜던트 pendant  커서 cursor  크림 cream  오버라이드 override  젤리 jelly  윙크 wink  포즈 pose  샤드 shard  글로벌 global  보드 board  글레이브 glaive  뮤즈 muse  컴퓨터 computer  와일드카드 wildcard
아메리카 America  ?엣지 edge  페이지 page  ?바론 Baron  고딕 gothic  윈터 winter  게이머 gamer  키보드 keyboard  아시안 Asian  아시아 Asia  판다 panda  시그니처 signature  파라오 pharaoh  세이렌 siren
배틀 battle  슈퍼스타 superstar  멘토 mentor  뮤직 music  패밀리 family  컬렉터 collector  컬렉션 collection  테마 theme  시리즈 series  엔트로피 entropy  프로토콜 protocol  드라이브 drive  파파라치 paparazzi
디바 diva  앨범 album  클릭 click  아우라 aura  파이팅 fighting  ?리드 lead  나이프 knife  ?브라더스 brothers  콘서트 concert  스릴 thrill  아르마딜로 armadillo  트롤 troll  크라켄 kraken
핑크 pink  코발트 cobalt  탄자나이트 tanzanite  블랙 black  옐로우 yellow  옐로카드 yellow_card  아이보리 ivory  누아르 noir  화이트 white  오렌지 orange  페스토 pesto  디저트 dessert  버블티 bubble_tea  밀크티 milk_tea
크리스탈 crystal  티타임 tea_time  가레나 Garena  바운스 bounce  서커스 circus  와우 wow  스트레스 stress  넥서스 nexus  캐스터 caster  ?티어 tier  임팩트 impact  클라이언트 client  스노우 snow  튀르키예 Türkiye
스트리밍 streaming  피타고라스 Pythagoras  오프닝 opening  크라운 crown  코믹 comic  상하이 Shanghai  인디 indie  커뮤니티 community  캡슐 capsule  스웨그 swag  스웩 swag  ?가스 gas  우드 wood  딜러 dealer  댄스 dance
선글라스 sunglasses  모던 modern  탱고 tango  네오 neo  게릴라 guerrilla  하이에나 hyena  캡틴 captain  시머 shimmer  쥬라기 Jurassic  삼바 samba  와일드 wild  라이더 rider  컬링 curling  레프러칸 leprechaun
커스텀 custom  토템 totem  메이드 maid  스트라이커 striker  ?데이즈 days  샤인 shine  보디 body  바디 body  아이디어 idea  캔버스 canvas  테니스 tennis  소프트웨어 software  유머 humor  메시지 message  체인 chain
콘크리트 concrete  스나이퍼 sniper  코브라 cobra  나노 nano  비디오 video  발할라 Valhalla  다이브 dive  리조트 resort  스포트라이트 spotlight  센스 sense  갈라쇼 gala_show  ?갈라 gala  버전 version  앙코르 encore  아이러니 irony
레시피 recipe  ?오븐 oven  카펫 carpet  커튼 curtain  사이코패스 psychopath  버터플라이 butterfly  유니폼 uniform  리테일 retail  저널 journal  메이저 major  ?트리 tree  티타늄 titanium  스크래처 scratcher  타이틀 title  사이즈 size
그루비 groovy  태그 tag  재규어 jaguar  페가수스 Pegasus  터널 tunnel  커피 coffee  투어 tour  토마토 tomato  스파크 spark  타이탄 titan  리치 lich  밴시 banshee  시미터 scimitar  렌즈 lens  카탈리스트 catalyst
실드 shield  네이비 navy  스텔라 stellar  스트라이프 stripe  레몬 lemon  레모네이드 lemonade  허니 honey  퐁듀 fondue  선데 sundae  과카몰리 guacamole  포레스트 forest  누들 noodle  알프레도 Alfredo  페이스트리 pastry  볼륨 volume  이메일 email
?원투 one-two  나이스 nice  큐피드 Cupid  팀워크 teamwork  팀원 team  ?캐리 carry  샌드위치 sandwich  무슈 monsieur  ?그레이 grey  ?서브 serve  팬덤 fandom  광팬 fan  헐크 hulk  보바 boba  팝콘 popcorn  쇼크 shock  헌터 hunter  ?키스 kiss  타코 taco
브로콜리 broccoli  앵그리 angry  고트 GOAT  타르트 tart  플렉스 flex  바게트 baguette  맘마미아 mamma_mia  로딩 loading  펜타 penta  디크립터 decrypter  ?코인 coin  유니버스 universe  러시아 Russia  러버 rubber  자카르타 Jakarta
베를린 Berlin  베이징 Beijing  스타터 starter  리브랜딩 rebranding  캐스팅 casting  ?민트 mint  셔벗 sherbet  탬버린 tambourine  ?유스 youth  아웃리치 outreach  버니 bunny  레거시 legacy  글래디에이터 gladiator  스페셜 special  프로모션 promotion
헤드폰 headphone  핸드폰 hand_phone  ?후드 hood  ?미러 mirror  해트트릭 hat_trick  티켓 ticket  파우더 powder  샤워 shower  토스트 toast  ?데이트 date  히비스커스 hibiscus  갬빗 gambit  에테리얼 ethereal  컨커시브 concussive  키네틱 kinetic
인터내셔널 international  웹툰 webtoon  노스페라투 Nosferatu  사무라이 samurai  카우걸 cowgirl  카우보이 cowboy  워털루 Waterloo  로드워리어 road_warrior  타임머신 time_machine  ?서퍼 surfer  사쿠라 sakura  사파리 safari  아웃백 outback
프랑스 France  이탈리아 Italy  하와이 Hawaii  스위스 Swiss  런던 London  스쿠버 scuba  옥토버페스트 Oktoberfest  노팅엄 Nottingham  스페이드 spade  클로버 clover  자켓 jacket  데몬 demon  골든레트리버 golden_retriever  골든 golden  스키 ski  카리스마 charisma
컬러 color  자칼 jackal  오아시스 oasis  힙합 hip-hop  스포티 sporty  락커룸 locker_room  퍼레이드 parade  카스트 caste  드루이드 druid  버스 bus  배드민턴 badminton  빈티지 vintage  스티커 sticker  베스트셀러 bestseller  호텔 hotel
세미나 seminar  킬러 killer  프린시팰러티 principality  패셔너블 fashionable  패셔니스타 fashionista  스콘 scone  코기 corgi  드라마 drama  파크 park  도널드 Donald  아방가르드 avant-garde  피트니스 fitness  콘텐츠 contents  타이어 tire
쇼맨십 showmanship  호스트 host  스트릿웨어 streetwear  스트리트 street  ?이슈 issue  해리어 harrier  아틀리에 atelier  로데오 rodeo  모바일 mobile  컨트롤러 controller  오리지널 original  컴백 comeback  스테이크 steak  마추픽추 Machu_Picchu
코팅 coating  레이피어 rapier  코커스패니얼 cocker_spaniel  턱시도 tuxedo  업로드 upload  실루엣 silhouette  패러글라이딩 paragliding  포스터 poster  페인팅 painting  바텐더 bartender  플레이팅 plating  켄타우로스 centaur
세몰리나 semolina  인턴 intern  트라토리아 trattoria  포모도로 pomodoro  웨이트리스 waitress  스카우터 scouter  뉴스 news  안드로이드 android  제피르 zephyr  하키 hockey  콜로세움 Colosseum  레비아탄 leviathan
?메모리 memory  ?메모 memo  퍼포먼스 performance  다이너마이트 dynamite  테너 tenor  핼러윈 Halloween  ?징글 jingle  스키마 schema  스튜디오 studio  인터뷰 interview  비글 beagle  ?가든 garden  아바타 avatar  버블 bubble
코코넛 coconut  펜트하우스 penthouse  펜트하우스_스위트 penthouse_suite  ?스위트 sweet  액티브 active  롤러스케이트 roller_skate  ?버터 butter  피닉스 phoenix  파스텔 pastel  베이퍼웨이브 vaporwave  오리온 Orion  페퍼민트 peppermint  트라우마 trauma  ?드릴 drill  ?오더 order
기타리스트 guitarist  포트폴리오 portfolio  소시지 sausage  아누비스 Anubis  비버 beaver  치타 cheetah  사바나 savanna  ?타르 tar  ?가이드 guide  ?타워 tower  드러머 drummer  드럼 drum  글로브 globe  피스톤 piston  제우스 Zeus  안드로메다 Andromeda  스캔들 scandal
카르파티아 Carpathia  와이퍼 wiper  카운트다운 countdown  ?콤비 combi  렌치 wrench  테라포밍 terraforming  보트 boat  칼라미티 calamity  체스 chess  스푼 spoon  라벨 label  ?마트 mart  하이브리드 hybrid  하이테크 high-tech  스텔스 stealth  워프 warp  파트타임 part-time
시뮬레이션 simulation  이퀄라이저 equalizer  레트로 retro  퓨처 future  트랙 track  바리스타 barista  ?콤보 combo  스타덤 stardom  코스메틱 cosmetic  드레스 dress  래퍼 rapper  마사지 massage  벤치 bench  레이스 lace  머그컵 mug_cup  토핑 topping  리뷰 review  파일럿 pilot
아첼레란도 accelerando  크레센도 crescendo  발라드 ballad  울트라 ultra  사우나 sauna  포르테 forte  피아니시모 pianissimo  시나몬 cinnamon  헤드라이너 headliner  백업 backup  코일 coil  ?프라이 fry  프랜차이즈 franchise  푸드 food  스시 sushi  ?튜브 tube  배럴 barrel
다크 dark  부츠 boots  길드 guild  ?슬로 slow  시티 city  드로이드 droid  마이너 minor  도넛 donut  비즈니스 business  휴머노이드 humanoid  ?라임 lime  스노클링 snorkeling  마스크 mask  가라테 karate  미팅 meeting  ?커플 couple  테이블 table  ?스토리 story  나폴레옹 Napoleon
콤플렉스 complex  파마산 Parmesan  넥타이 necktie  아틀라스 Atlas  ?스카이 sky  콜라 cola  ?메이킹 making  스타일리시 stylish  센세이셔널 sensational  슬럼프 slump  슬럼가 slum  리볼버 revolver  인터페이스 interface  ?버그 bug  캣워크 catwalk  할라페뇨 jalapeño  베이컨 bacon
배터리 battery  코트 coat  ?아이스하키 ice_hockey  ?아이스 ice  스케이팅 skating  뉴에이지 new_age  미니어처 miniature
시즌 season  랭크 rank  챌린저 challenger  챌린지 challenge  메카닉 mechanic  메카 mecha  이스포츠 esports  스포츠 sports  덩크 dunk  메이커 maker  루돌프 Rudolph  와이어 wire  핫도그 hot_dog  핫초코 hot_chocolate  바비큐 barbecue  코스플레이어 cosplayer  ?코스 course  펑크 punk  베테랑 veteran
블랙홀 black_hole  캐릭터 character  실크 silk  ?파이어 fire  디자이너 designer  디자인 design  어워즈 awards  초콜릿 chocolate  테스트 test  ?매너 manner  디지털 digital  ?랜드 land  크리스마스 Christmas  ?가드 guard  서핑 surfing  골키퍼 goalkeeper  매니저 manager  ?모션 motion  장르 genre  벨트 belt  ?아트 art
파이프 pipe  ?필드 field  ?라이트 light  ?와인 wine  텐트 tent  캠핑 camping  ?리얼 real  브레이커 breaker  ?타임 time  하이파이브 high_five  모닝콜 morning_call  메달 medal  세레나데 serenade  드라이빙 driving  ?스피드 speed  던전 dungeon  스펙트럼 spectrum  ?히어로 hero  마니아 mania  뮤지션 musician  ?서비스 service  카오스 chaos  ?피스 peace  램프 lamp  ?스톤 stone
랜덤 random  헤어스타일 hairstyle  롱소드 long_sword  보너스 bonus  콜라보 collab  부스트 boost
룬테라 Runeterra  데마시아 Demacia  녹서스 Noxus  아이오니아 Ionia  프렐요드 Freljord  필트오버 Piltover  자운 Zaun  슈리마 Shurima  빌지워터 Bilgewater  타곤 Targon  이쉬탈 Ixtal  이케시아 Icathia  밴들_시티 Bandle_City  밴들 Bandle  카마보르 Camavor  킨코우 Kinkou  아바로사 Avarosa  룬에테라 Runeterra
발로란 Valoran  부흐루 Buhru  나가카보로스 Nagakabouros  이졸데 Isolde  윌럼프 Willump  스칼 Skaarl  라아스트 Rhaast  발러 Valor  티버 Tibbers  밴더 Vander  알룬 Alune  레나타 Renata  ?켄치 Kench  ?자르반 Jarvan  ?문도 Mundo  메다르다 Medarda  키라먼 Kiramman  베사니 Vesani  바스타야 vastaya  요들 yordle  솔라리 Solari  루나리 Lunari  라코어 Rakkor
쿠뭉구 Kumungu  말콤 Malcolm  우잘 Uzal  아트레우스 Atreus  탈리스 Talis  볼라크넌 Volrachnun  로렌트 Laurent  크라운가드 Crownguard  드류바스크 drüvask  스틱스브리지 Styxbridge  쿠토 Couteau
라바돈 Rabadon  도란 Doran  구인수 Guinsoo  루난 Runaan  스태틱 Statikk  란두인 Randuin  리안드리 Liandry  루덴 Luden  라일라이 Rylai  스테락 Sterak  티아맷 Tiamat  맬모셔스 Malmortius  요우무 Youmuu  미카엘 Mikael  도미닉 Dominik  지크 Zeke  워모그 Warmog  메자이 Mejai  세릴다 Serylda  헬리아 Helia  케이닉 Kaenic  루컨 Rookern  바미 Bami  액시옴 axiom  마나무네 Manamune  무라마나 Muramana  존야 Zhonya  나보리 Navori  콜필드 Caulfield  헥스텍 Hextech  헥스_플래시 Hexflash
점멸_와드 ward  패스 pass  레넥토이 Renektoy  픽스 Pix  이오니아 Ionian  ?베리 berry  세바스찬 Sebastien  잭시무스 Jaximus  티키 tiki  엘리시아 Elysia  에스터크레스트 Estercrest  엔토포 Ntofo  ?패스트 fast  크리퍼웨이 Creepaway  메조락스 Mezzorax  하이퍼가이즈 Hyperguise  작쇼 Jak'Sho
리겔 Rigel  브로넥톤 Bronekton  메타골렘 Metagolem  쿠로 Kuro  가이스트 Geist  라스무스 Rasmus  미르미돈 Myrmidon  프로그레스 Progress  ?와트 watt  듀럼 durum  해머잭 Hammerjack  프린치페사 principessa  페르페투움 perpetuum  페링 Perring  ?프리 free  보우건 bowgun  ?미스 miss  녹스토라 Nox'toraa  시파카 Sypakaa  아슐레쉬 Ashlesh  모스본 Mossborn
스텐토루스 Stentorus  브리슬 Bristle  브리스테크 Bristech  베아트리스 Beatrice  드레그본 Dregbourne  타고니우스 Targonius  토비아스 Tobias  펠릭스 Felix  히라클 Hiraclaw  제임스 James  제레미아 Jeremiah  하세기 Hasagi  케간 Kegan  버센치아 Vercentia  오시아 Ossia  클레듈라 Kledula  칸메이 Kanmei  라이트페더 Lightfeather  라이트실드 Lightshield  ?아카나 Akana  오코노 Ocono  암리타 amrita
스케어볼 Scareball  테라메크 Terramech  자이발바 Xibalba  앨비온 Albion  제르사이 Xer'Sai  이샤오칸 Ixaocan  빈테르 Winther  프랑켄티버 Frankentibbers  ?엑소 Exo  ?안티 anti
듀란달 Durandal  듀란드 Durand  페르세우스 Perseus  칼리고 Caligo
팀 team  룬 rune  팬 fan  홀 hall  팝 pop  컵 cup  킹 king  퀸 queen  봇 bot  골 goal  탑 top  웹 web  팩 pack  킬 kill  랩 rap  록 rock  킥 kick  슛 shoot  빅 big  뉴 new  건 gun  쇼 show  런 run  잼 jam  링 ring  딥 dip  픽 pick  볼 ball  맵 map  폼 form  존 zone  덕 duck  업 up  씬 scene
`;

export interface Loanword {
  word: string;
  origin: string;
  /** 只有同一段官方英文裡有這個字才標 */
  strict: boolean;
}

export const LOANWORDS: Loanword[] = WORDS.trim()
  .split(/\s+/)
  .reduce<Loanword[]>((out, piece, i, all) => {
    if (i % 2) return out;
    const word = piece.replace(/^\?/, '').replaceAll('_', ' ');
    out.push({ word, origin: all[i + 1].replaceAll('_', ' '), strict: piece.startsWith('?') || word.length === 1 });
    return out;
  }, []);
