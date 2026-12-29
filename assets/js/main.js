/* ==========================================================================
   DPT — Site officiel
   Script commun à toutes les pages.

   Vous n'avez normalement PAS besoin de modifier ce fichier :
   - les morceaux se gèrent dans  assets/data/tracks.json
   - les liens, l'e-mail et le slogan se gèrent dans  assets/data/site.json
   ========================================================================== */

(function () {
  "use strict";

  var TRACKS_URL = "assets/data/tracks.json";
  var SITE_URL = "assets/data/site.json";

  /* Icônes des plateformes (tracés SVG, source : Simple Icons, licence CC0). */
  var ICONS = {
    spotify: "M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z",
    appleMusic: "M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.045-1.773-.6-1.943-1.536a1.88 1.88 0 011.038-2.022c.323-.16.67-.25 1.018-.324.378-.082.758-.153 1.134-.24.274-.063.457-.23.51-.516a.904.904 0 00.02-.193c0-1.815 0-3.63-.002-5.443a.725.725 0 00-.026-.185c-.04-.15-.15-.243-.304-.234-.16.01-.318.035-.475.066-.76.15-1.52.303-2.28.456l-2.325.47-1.374.278c-.016.003-.032.01-.048.013-.277.077-.377.203-.39.49-.002.042 0 .086 0 .13-.002 2.602 0 5.204-.003 7.805 0 .42-.047.836-.215 1.227-.278.64-.77 1.04-1.434 1.233-.35.1-.71.16-1.075.172-.96.036-1.755-.6-1.92-1.544-.14-.812.23-1.685 1.154-2.075.357-.15.73-.232 1.108-.31.287-.06.575-.116.86-.177.383-.083.583-.323.6-.714v-.15c0-2.96 0-5.922.002-8.882 0-.123.013-.25.042-.37.07-.285.273-.448.546-.518.255-.066.515-.112.774-.165.733-.15 1.466-.296 2.2-.444l2.27-.46c.67-.134 1.34-.27 2.01-.403.22-.043.442-.088.663-.106.31-.025.523.17.554.482.008.073.012.148.012.223.002 1.91.002 3.822 0 5.732z",
    youtube: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
    deezer: "M0 18h4v3H0zm5 0h4v3H5zm0-4h4v3H5zm5 4h4v3h-4zm0-4h4v3h-4zm0-4h4v3h-4zm5 8h4v3h-4zm0-4h4v3h-4zm0-4h4v3h-4zm0-4h4v3h-4zm5 12h4v3h-4zm0-4h4v3h-4zm0-4h4v3h-4zm0-4h4v3h-4zm0-4h4v3h-4z",
    youtubeMusic: "M12 0C5.376 0 0 5.376 0 12s5.376 12 12 12 12-5.376 12-12S18.624 0 12 0zm0 19.104c-3.924 0-7.104-3.18-7.104-7.104S8.076 4.896 12 4.896s7.104 3.18 7.104 7.104-3.18 7.104-7.104 7.104zm0-13.332c-3.432 0-6.228 2.796-6.228 6.228S8.568 18.228 12 18.228s6.228-2.796 6.228-6.228S15.432 5.772 12 5.772zM9.684 15.54V8.46L15.816 12l-6.132 3.54z",
    soundcloud: "M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z",
    tidal: "M12.012 3.992L8.008 7.996 4.004 3.992 0 7.996 4.004 12l4.004-4.004L12.012 12l-4.004 4.004 4.004 4.004 4.004-4.004L12.012 12l4.004-4.004-4.004-4.004zM16.042 7.996l3.979-3.979L24 7.996l-3.979 3.979z",
    amazonMusic: "M14.8454 9.4083c-1.3907 1.0194-3.405 1.563-5.1424 1.563a9.333 9.333 0 0 1-6.2768-2.3835c-.1313-.117-.0143-.277.1415-.1846a12.693 12.693 0 0 0 6.285 1.6574c1.5384 0 3.2348-.318 4.7917-.9764.2359-.0985.4328.1538.203.324h-.002zm.5784-.6564c-.1784-.2257-1.1753-.1087-1.6225-.0554-.1374.0164-.158-.1026-.0349-.1867.796-.5558 2.0984-.3958 2.2502-.2092.1539.1867-.041 1.4872-.7856 2.1087-.1149.0964-.2236.0451-.1723-.082.1682-.4165.5436-1.3498.3651-1.5754zm-1.5917-4.1702v-.5394c0-.082.0615-.1375.1374-.1375h2.4348c.078 0 .1395.0554.1395.1354v.4636c0 .078-.0656.1805-.1846.3405L15.0997 6.635c.4677-.0102.9641.0595 1.3887.2974.0964.0534.123.1334.1292.2113v.5744c0 .082-.0882.1723-.1784.123a2.8163 2.8163 0 0 0-2.5723.0062c-.0861.0451-.1743-.0451-.1743-.1251v-.5477c0-.0882.002-.238.0902-.3713l1.4626-2.0881h-1.2718c-.078 0-.1415-.0534-.1436-.1354l.002.002zm4.808-.7466c1.0995 0 1.6944.9395 1.6944 2.1333 0 1.1528-.6564 2.0676-1.6943 2.0676-1.079 0-1.6656-.9395-1.6656-2.1087 0-1.1774.5948-2.0922 1.6656-2.0922zm.0062.7713c-.5456 0-.5805.7384-.5805 1.202 0 .4615-.0061 1.4481.5744 1.4481.5743 0 .601-.7958.601-1.282 0-.318-.0144-.6994-.1108-1.001-.082-.2625-.2482-.3671-.4841-.3671zm-6.008 3.3414c-.0493.041-.1395.0451-.1744.0164-.2543-.1949-.4246-.4923-.4246-.4923-.4061.4123-.6954.5374-1.2225.5374-.6215 0-1.1077-.3835-1.1077-1.1486a1.2512 1.2512 0 0 1 .7897-1.2041c.402-.1764.9641-.2072 1.3928-.2564 0 0 .0349-.4615-.0902-.6297a.521.521 0 0 0-.4164-.1908c-.2728 0-.5395.1477-.5928.4328-.0144.082-.0739.1518-.1395.1436L9.945 5.08a.1292.1292 0 0 1-.1108-.1537c.1641-.8657.9498-1.1282 1.6554-1.1282.361 0 .8307.0964 1.1158.3671.359.3344.3262.7795.3262 1.2677v1.1487c0 .3446.1436.4964.279.681.0471.0677.0574.1477-.002.197-.1519.125-.5703.4881-.5703.4881zm-.7467-1.7969v-.16c-.5353 0-1.1015.115-1.1015.7426 0 .318.1662.5333.4513.5333.2051 0 .3938-.1272.5128-.3344.1436-.2564.1374-.4943.1374-.7815zM2.9278 7.948c-.0472.041-.1375.045-.1723.0163-.2544-.1949-.4246-.4923-.4246-.4923-.4082.4123-.6954.5374-1.2226.5374-.6235 0-1.1076-.3835-1.1076-1.1486a1.2512 1.2512 0 0 1 .7897-1.2041c.402-.1764.964-.2072 1.3928-.2564 0 0 .0348-.4615-.0903-.6297a.521.521 0 0 0-.4164-.1908c-.2748 0-.5395.1477-.5928.4328-.0143.082-.0759.1518-.1395.1436L.2345 5.08a.1292.1292 0 0 1-.1087-.1537c.162-.8657.9497-1.1282 1.6553-1.1282.361 0 .8308.0964 1.1159.3671.359.3344.324.7795.324 1.2677v1.1487c0 .3446.1437.4964.279.681.0472.0677.0575.1477-.002.197-.1518.125-.5702.4881-.5702.4881zm-.7446-1.797v-.16c-.5354 0-1.1015.115-1.1015.7426 0 .318.164.5333.4512.5333.2052 0 .3939-.1272.5128-.3344.1436-.2564.1375-.4943.1375-.7815zm2.9127-.3343v2.002a.1379.1379 0 0 1-.1395.1374H4.218a.1374.1374 0 0 1-.1395-.1374v-3.766a.1379.1379 0 0 1 .1395-.1375h.6913a.1374.1374 0 0 1 .1374.1374v.482h.0143c.1805-.4758.519-.6994.9744-.6994.4636 0 .7528.2236.962.6995a1.0523 1.0523 0 0 1 1.0215-.6995c.3118 0 .6502.1272.8574.4143.236.318.1867.7795.1867 1.1857v2.3855c0 .076-.0636.1354-.1436.1354H8.181a.1374.1374 0 0 1-.1334-.1354v-2.004c0-.16.0144-.558-.0205-.7077-.0554-.2564-.2215-.3282-.4369-.3282a.4923.4923 0 0 0-.441.3118c-.076.1908-.0698.5087-.0698.724v2.0041c0 .076-.0635.1354-.1435.1354h-.7385a.1374.1374 0 0 1-.1333-.1354v-2.004c0-.4226.0677-1.042-.4574-1.042-.5334 0-.5128.603-.5128 1.042h.002zm16.8077 2.002a.1374.1374 0 0 1-.1374.1374h-.7405a.1374.1374 0 0 1-.1374-.1374v-3.766a.1374.1374 0 0 1 .1374-.1375h.683c.0821 0 .1396.0636.1396.1067v.5764h.0143c.2051-.517.4964-.7631 1.0092-.7631.3323 0 .6564.119.8636.4451.1928.3036.1928.8123.1928 1.1774V7.837a.1395.1395 0 0 1-.1415.119h-.7426a.1395.1395 0 0 1-.1313-.119V5.552c0-.763-.2933-.7856-.4635-.7856-.197 0-.357.1538-.4246.2953a1.7025 1.7025 0 0 0-.1231.722l.002 2.0349zM.1914 20.0582c-.1271 0-.1907-.0615-.1907-.1907v-4.4491c0-.1272.0636-.1908.1907-.1908H.616c.0616 0 .1129.0144.1477.039.0349.0246.0595.0738.0718.1436l.0575.3035c.6133-.4184 1.2102-.6276 1.7907-.6276.5948 0 .9969.2256 1.2081.6769.6318-.4513 1.2636-.677 1.8954-.677.441 0 .7794.1231 1.0153.3693.236.2502.3549.603.3549 1.0584v3.3538c0 .1271-.0656.1907-.1928.1907h-.5641c-.1272 0-.1928-.0615-.1928-.1907v-3.085c0-.318-.0616-.5539-.1805-.7057-.1231-.1538-.3139-.2297-.5744-.2297-.4677 0-.9353.1436-1.4092.4307a.997.997 0 0 1 .0103.1416v3.448c0 .1272-.0636.1908-.1908.1908H3.297c-.1272 0-.1908-.0615-.1908-.1907v-3.085c0-.318-.0615-.5539-.1825-.7057-.1231-.1538-.3139-.2297-.5744-.2297-.4861 0-.9517.1395-1.399.4205v3.5999c0 .1271-.0615.1907-.1907.1907H.1914zm9.731.1436c-.4533 0-.8-.1272-1.044-.3815-.242-.2544-.3631-.6133-.3631-1.0769v-3.321c0-.1292.0615-.1927.1908-.1927h.564c.1293 0 .1929.0635.1929.1907v3.0215c0 .3425.0656.5948.201.7569.1333.162.3487.242.642.242.4595 0 .923-.1518 1.3887-.4574v-3.565c0-.1272.0615-.1908.1908-.1908h.564c.1293 0 .1929.0636.1929.1908v4.4511c0 .1252-.0636.1887-.1928.1887h-.4103c-.0636 0-.1149-.0123-.1497-.0369-.0349-.0266-.0575-.0738-.0718-.1436l-.0657-.3323c-.5948.437-1.204.6564-1.8297.6564zm5.4399 0c-.5374 0-1.0195-.0882-1.4461-.2666a.3754.3754 0 0 1-.158-.1047c-.0287-.039-.043-.0984-.043-.1805v-.2687c0-.1148.0369-.1723.1148-.1723.0452 0 .1231.0205.238.0575.4225.1333.8615.199 1.3128.199.3138 0 .5517-.0616.7138-.1806.164-.121.244-.2954.244-.523a.4923.4923 0 0 0-.1476-.3734 1.606 1.606 0 0 0-.5415-.285l-.8144-.3037c-.7097-.2605-1.0625-.7056-1.0625-1.3333 0-.4143.16-.7487.484-1.001.3221-.2543.7447-.3815 1.2677-.3815a3.487 3.487 0 0 1 1.2164.2195c.076.0246.1313.0574.1641.0985.0308.041.0472.1025.0472.1846v.2584c0 .1149-.041.1723-.123.1723a.8615.8615 0 0 1-.2216-.0472 3.5495 3.5495 0 0 0-1.0359-.1538c-.6112 0-.919.2072-.919.6195 0 .164.0514.2953.154.3897.1025.0964.3035.201.603.3159l.7466.2872c.3774.1436.6482.318.8144.519.1661.1989.2482.4574.2482.7753 0 .4513-.1682.8102-.5067 1.0769-.3385.2666-.7877.4-1.3497.4v.002zm3.0645-.1436c-.1272 0-.1928-.0615-.1928-.1907v-4.4491c0-.1272.0656-.1908.1928-.1908h.5641c.1272 0 .1928.0636.1928.1908v4.4511c0 .1251-.0656.1887-.1928.1887h-.564zm.2872-5.688c-.1846 0-.3303-.0513-.437-.1559a.558.558 0 0 1-.1579-.4143c0-.1724.0534-.3098.158-.4144a.5907.5907 0 0 1 .4369-.158c.1846 0 .3282.0534.4349.158.1066.1026.1579.242.1579.4144 0 .1702-.0513.3076-.158.4143-.1046.1026-.2502.1559-.4348.1559zm4.002 5.7926c-.7529 0-1.3293-.2133-1.7272-.642-.4-.4307-.599-1.0502-.599-1.8625 0-.8061.2052-1.4318.6175-1.8728.4102-.441.9948-.6625 1.7476-.6625.3446 0 .683.0615 1.0154.1825.0697.0247.119.0554.1477.0944s.043.1026.043.1908v.2564c0 .1271-.041.1907-.123.1907-.0329 0-.082-.0082-.1539-.0287a2.8307 2.8307 0 0 0-.7959-.1128c-.5353 0-.923.1333-1.1589.404s-.3528.6996-.3528 1.2924v.123c0 .5764.119 1.001.359 1.2718.24.2687.6174.404 1.1343.404.2666 0 .5538-.043.8615-.1332.0718-.0206.119-.0288.1436-.0288.082 0 .1251.0636.1251.1908v.2585c0 .082-.0123.1435-.039.1805-.0246.0369-.0759.0718-.1518.1025-.3138.1354-.6769.201-1.0933.201z",
    instagram: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
    tiktok: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
    x: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
    facebook: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
    play: "M8 5v14l11-7z",
    video: "M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z",
    search: "M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
  };

  /* Noms affichés des plateformes et réseaux, dans l'ordre d'affichage. */
  var LABELS = {
    spotify: "Spotify",
    appleMusic: "Apple Music",
    youtube: "YouTube",
    deezer: "Deezer",
    instagram: "Instagram",
    tiktok: "TikTok",
    x: "X",
    facebook: "Facebook"
  };

  /* Plateformes d'écoute affichées sous chaque morceau, dans l'ordre.
     Un lien vide (ou absent) dans tracks.json = bouton masqué. */
  var TRACK_PLATFORMS = {
    spotify: "Spotify",
    appleMusic: "Apple Music",
    youtube: "YouTube",
    youtubeMusic: "YouTube Music",
    deezer: "Deezer",
    soundcloud: "SoundCloud",
    tidal: "Tidal",
    amazonMusic: "Amazon Music",
    anghami: "Anghami",
    iheart: "iHeartRadio"
  };

  /* Textes des étiquettes de statut (déjà sortie / à venir). */
  var STATUS_LABELS = {
    out: "En écoute",
    soon: "À venir"
  };

  /* Correspondance entre le champ "type" d'un morceau et les filtres. */
  var TYPES = {
    single: "Single",
    ep: "EP",
    album: "Album",
    featuring: "Featuring"
  };

  /* ---------------------------------------------------------------------- */
  /* Utilitaires                                                             */
  /* ---------------------------------------------------------------------- */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) return;
      if (k === "text") node.textContent = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function icon(name) {
    var path = ICONS[name];
    if (!path) return null;
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    svg.appendChild(p);
    return svg;
  }

  function isFilled(value) { return typeof value === "string" && value.trim() !== ""; }

  function getJSON(url) {
    return fetch(url, { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error(url + " : " + res.status);
      return res.json();
    });
  }

  /* Tout lien vers un autre site s'ouvre dans un nouvel onglet. */
  function externalize(root) {
    $$("a[href^='http']", root).forEach(function (a) {
      if (a.hostname && a.hostname !== location.hostname) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Navigation mobile (menu burger)                                         */
  /* ---------------------------------------------------------------------- */

  function initNav() {
    var toggle = $(".nav-toggle");
    var nav = $("#site-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
      nav.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { setOpen(false); }); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Paramètres du site (site.json)                                          */
  /* ---------------------------------------------------------------------- */

  function renderSocials(socials) {
    $$("[data-socials]").forEach(function (list) {
      list.innerHTML = "";
      Object.keys(LABELS).forEach(function (key) {
        var url = socials && socials[key];
        if (!isFilled(url)) return; // lien vide = bouton masqué
        var a = el("a", { href: url }, [icon(key), el("span", { text: LABELS[key] })]);
        list.appendChild(el("li", {}, [a]));
      });
    });
    // Blocs « Suivre DPT » : masqués tant qu'aucun réseau n'est renseigné.
    var hasSocials = Object.keys(LABELS).some(function (k) { return socials && isFilled(socials[k]); });
    $$("[data-if-socials]").forEach(function (n) { n.hidden = !hasSocials; });
    $$("[data-if-no-socials]").forEach(function (n) { n.hidden = hasSocials; });
  }

  /* Lien « Vote » du menu : masqué tant qu'aucun vote n'est publié
     (assets/data/duels.json vide), pour ne pas mener à une page vide. */
  function initVoteLinks() {
    if (/vote\.html$/.test(location.pathname)) return;
    var links = $$("a[href='vote.html']");
    if (!links.length) return;
    getJSON("assets/data/duels.json").then(function (duels) {
      var none = !Array.isArray(duels) || !duels.length;
      links.forEach(function (a) {
        var item = a.parentNode && a.parentNode.tagName === "LI" ? a.parentNode : a;
        item.hidden = none;
      });
    }).catch(function () { /* en cas d'erreur, le lien reste visible */ });
  }

  /* Photo officielle et logo : chemins réglés dans site.json (images). */
  function applyImages(images) {
    if (!images) return;
    if (isFilled(images.logo)) {
      $$("[data-logo]").forEach(function (img) { img.src = images.logo; });
    }
    if (isFilled(images.artist)) {
      $$("[data-artist-photo]").forEach(function (img) { img.src = images.artist; });
      // Accueil : l'avatar découpé ne vaut que pour la photo dont il est tiré.
      var scene = $("[data-avatar-version]");
      if (scene && images.artist.indexOf(scene.getAttribute("data-avatar-version")) === -1 && !$(".scene-photo", scene)) {
        $$(".scene-corps, .scene-tete, .scene-toucher", scene).forEach(function (n) { n.remove(); });
        $(".scene-perso", scene).appendChild(el("img", { "class": "scene-photo", src: images.artist, alt: "Portrait de l’artiste DPT" }));
      }
    }
    // Photo « À propos » : la sienne si elle existe, sinon la photo officielle.
    var about = isFilled(images.about) ? images.about : images.artist;
    if (isFilled(about)) {
      $$("[data-about-photo]").forEach(function (img) { img.src = about; });
    }
    // Icône du site : le ?v= force les navigateurs à recharger la nouvelle icône.
    if (isFilled(images.icon)) {
      var version = (images.icon.split("?")[1] || "");
      if (version) {
        $$("link[rel='icon'], link[rel='apple-touch-icon']").forEach(function (link) {
          link.href = link.getAttribute("href").split("?")[0] + "?" + version;
        });
      }
    }
  }

  /* Un texte saisi dans l'admin : une ligne vide sépare deux paragraphes. */
  function fillText(selector, text) {
    var boxes = $$(selector);
    if (!boxes.length) return isFilled(text);
    var paragraphs = String(text || "").split(/\n\s*\n/)
      .map(function (p) { return p.trim(); })
      .filter(Boolean);
    boxes.forEach(function (box) {
      box.innerHTML = "";
      paragraphs.forEach(function (p) { box.appendChild(el("p", { text: p })); });
      // Le bloc entier (titre compris) disparaît tant que le texte n'est pas renseigné.
      var block = box.closest("[data-block]") || box;
      block.hidden = !paragraphs.length;
    });
    return paragraphs.length > 0;
  }

  function applyAbout(about) {
    about = about || {};
    var filled = [
      fillText("[data-about-intro]", about.intro),
      fillText("[data-about-bio]", about.bio),
      fillText("[data-about-universe]", about.universe),
      fillText("[data-about-influences]", about.influences),
      fillText("[data-about-quote]", about.quote)
    ].some(Boolean);
    $$("[data-if-no-about]").forEach(function (n) { n.hidden = filled; });
  }

  function applyLegal(legal) {
    legal = legal || {};
    fillText("[data-legal-publisher]", legal.publisher);
    fillText("[data-legal-manager]", legal.manager);
    fillText("[data-legal-privacy]", legal.privacy);
  }

  function applySite(site) {
    if (!site) return;

    applyImages(site.images);
    applyAbout(site.about);
    applyLegal(site.legal);

    if (isFilled(site.listenLink)) {
      $$("[data-listen]").forEach(function (a) { a.href = site.listenLink; });
    }

    $$("[data-tagline]").forEach(function (node) {
      if (isFilled(site.tagline)) node.textContent = site.tagline;
      else node.hidden = true;
    });

    renderSocials(site.socials);

    // Contact : e-mail
    var hasEmail = isFilled(site.email);
    $$("[data-email]").forEach(function (a) {
      if (hasEmail) {
        a.href = "mailto:" + site.email;
        a.textContent = site.email;
      }
    });
    $$("[data-if-email]").forEach(function (n) { n.hidden = !hasEmail; });
    $$("[data-if-no-email]").forEach(function (n) { n.hidden = hasEmail; });

    // Contact : formulaire (Formspree)
    var form = $("#contact-form");
    var hasForm = isFilled(site.formspreeId);
    $$("[data-if-form]").forEach(function (n) { n.hidden = !hasForm; });
    $$("[data-if-no-form]").forEach(function (n) { n.hidden = hasForm; });
    if (form && hasForm) initForm(form, "https://formspree.io/f/" + site.formspreeId.trim());

    externalize(document);
  }

  function initForm(form, action) {
    form.action = action;
    var status = $(".form-status", form);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var button = $("button[type='submit']", form);
      button.disabled = true;
      status.textContent = "Envoi en cours…";
      fetch(action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error(res.status);
          form.reset();
          status.textContent = "Merci, votre message a bien été envoyé.";
        })
        .catch(function () {
          status.textContent = "L'envoi a échoué. Réessayez ou écrivez directement par e-mail.";
        })
        .then(function () { button.disabled = false; });
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Morceaux (tracks.json)                                                  */
  /* ---------------------------------------------------------------------- */

  function typeKey(track) {
    var t = String(track.type || "").trim().toLowerCase();
    return TYPES[t] ? t : "";
  }

  function trackYear(track) {
    var m = String(track.releaseDate || "").match(/\d{4}/);
    return m ? m[0] : "";
  }

  var MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  /* Statut d'une sortie, uniquement d'après les données saisies (rien n'est deviné) :
     - date complète AAAA-MM-JJ encore à venir  -> « À venir » + compte à rebours ;
     - case « Pas encore sorti » cochée (upcoming) sans date passée -> « À venir », sans compte à rebours ;
     - tout le reste -> « En écoute ». Une date passée l'emporte toujours. */
  function releaseInfo(track) {
    var raw = String(track.releaseDate || "").trim();
    var parts = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var date = parts ? new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]), 0, 0, 0) : null;
    if (date && isNaN(date.getTime())) date = null;

    if (date) {
      var text = Number(parts[3]) + " " + MONTHS[Number(parts[2]) - 1] + " " + parts[1];
      return { status: date.getTime() > Date.now() ? "soon" : "out", date: date, text: text };
    }
    return { status: track.upcoming === true ? "soon" : "out", date: null, text: "" };
  }

  /* « 3 j 04 h 12 min 07 s » — recalculé chaque seconde. */
  function remainingText(target) {
    var left = Math.max(0, target - Date.now());
    var sec = Math.floor(left / 1000);
    var days = Math.floor(sec / 86400);
    var hours = Math.floor((sec % 86400) / 3600);
    var minutes = Math.floor((sec % 3600) / 60);
    var seconds = sec % 60;
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return (days ? days + " j " : "") + pad(hours) + " h " + pad(minutes) + " min " + pad(seconds) + " s";
  }

  /* Un seul minuteur met à jour tous les comptes à rebours de la page. */
  var countdownTimer = null;
  function tickCountdowns() {
    var nodes = $$("[data-countdown]");
    if (!nodes.length) {
      if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
      return;
    }
    nodes.forEach(function (node) {
      var target = Number(node.getAttribute("data-countdown"));
      if (!target) return;
      if (target <= Date.now()) {
        node.textContent = "Disponible maintenant";
        node.removeAttribute("data-countdown");
        var card = node.closest(".track-card");
        if (card) {
          card.classList.remove("is-soon");
          var badge = card.querySelector(".track-status");
          if (badge) badge.remove();
        }
        return;
      }
      node.textContent = remainingText(target);
    });
  }

  function startCountdowns() {
    tickCountdowns();
    if (!countdownTimer && $$("[data-countdown]").length) countdownTimer = setInterval(tickCountdowns, 1000);
  }

  // ---- Mini clip : une seule fenêtre vidéo partagée par toutes les cartes ----
  var clipDialog = null;
  function closeClip() {
    if (!clipDialog) return;
    var video = $("video", clipDialog);
    video.pause();
    video.removeAttribute("src");
    video.load();
    clipDialog.hidden = true;
    document.body.classList.remove("clip-open");
    if (clipDialog._opener) clipDialog._opener.focus();
  }
  function openClip(track, opener) {
    if (!clipDialog) {
      clipDialog = el("div", { "class": "clip-modal", role: "dialog", "aria-modal": "true", "aria-labelledby": "clip-modal-title", hidden: "" }, [
        el("div", { "class": "clip-backdrop", "data-clip-close": "" }),
        el("div", { "class": "clip-box" }, [
          el("div", { "class": "clip-head" }, [
            el("p", { "class": "clip-title", id: "clip-modal-title" }),
            el("button", { "class": "clip-close", type: "button", "aria-label": "Fermer le mini clip", "data-clip-close": "", text: "×" })
          ]),
          el("video", { controls: "", playsinline: "", preload: "metadata" })
        ])
      ]);
      clipDialog.addEventListener("click", function (e) {
        if (e.target.hasAttribute("data-clip-close")) closeClip();
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && clipDialog && !clipDialog.hidden) closeClip();
      });
      document.body.appendChild(clipDialog);
    }
    var video = $("video", clipDialog);
    $(".clip-title", clipDialog).textContent = "Mini clip · " + (track.title || "");
    video.setAttribute("aria-label", "Mini clip de « " + (track.title || "") + " »");
    if (isFilled(track.cover)) video.poster = track.cover; else video.removeAttribute("poster");
    video.src = track.clip;
    clipDialog._opener = opener;
    clipDialog.hidden = false;
    document.body.classList.add("clip-open");
    $(".clip-close", clipDialog).focus();
    var play = video.play();
    if (play && play.catch) play.catch(function () { /* lecture lancée par l'utilisateur via les contrôles */ });
  }

  function trackCard(track) {
    var title = track.title || "Sans titre";
    var cover = isFilled(track.cover) ? track.cover : "assets/img/covers/placeholder.jpg";
    var type = TYPES[typeKey(track)] || track.type || "";
    var year = trackYear(track);
    var artist = isFilled(track.artist) ? track.artist : "DPT";
    var release = releaseInfo(track);
    var soon = release.status === "soon";

    var img = el("img", {
      src: cover,
      alt: "Pochette de « " + title + " » — " + artist,
      width: "800",
      height: "800",
      loading: "lazy",
      decoding: "async"
    });
    img.addEventListener("error", function () {
      if (img.src.indexOf("placeholder.jpg") === -1) img.src = "assets/img/covers/placeholder.jpg";
    }, { once: true });

    // Sur la pochette, seule l'étiquette « À venir » est affichée : le reste
    // (type, année) passe sous le titre pour ne pas cacher le visuel.
    var coverBox = el("div", { "class": "track-cover" }, [
      img,
      soon ? el("span", { "class": "track-status is-soon", text: STATUS_LABELS.soon }) : null
    ]);

    var when = release.date ? "Sortie le " + release.text : "Date de sortie bientôt annoncée";
    var meta = [artist, type, soon ? when : year].filter(Boolean).join(" · ");
    var head = el("div", {}, [
      // Le titre mène à la page du morceau (titres/<id>.html, générée pour le référencement).
      el("h3", { "class": "track-title" }, [
        /^[a-z0-9][a-z0-9-]*$/.test(String(track.id || ""))
          ? el("a", { href: "titres/" + track.id + ".html", text: title })
          : el("span", { text: title })
      ]),
      el("p", { "class": "track-meta", text: meta })
    ]);

    // Compte à rebours jusqu'à la sortie (uniquement pour les morceaux à venir).
    var countdown = null;
    if (soon && release.date) {
      countdown = el("p", { "class": "countdown" }, [
        el("span", { "class": "countdown-label", text: "Disponible dans" }),
        el("time", {
          "class": "countdown-value",
          "data-countdown": String(release.date.getTime()),
          datetime: track.releaseDate,
          text: remainingText(release.date.getTime())
        })
      ]);
    }

    var actions = el("div", { "class": "track-actions" });
    if (isFilled(track.mainLink)) {
      actions.appendChild(el("a", {
        "class": soon ? "btn btn-ghost" : "btn btn-primary",
        href: track.mainLink,
        "aria-label": (soon ? "Voir la page de « " : "Écouter « ") + title + " »"
      }, [soon ? null : icon("play"), el("span", { text: soon ? "Voir la page" : "Écouter" })]));
    }

    // Mini clip vidéo du morceau (champ « clip » de tracks.json), s'il existe.
    if (isFilled(track.clip)) {
      var clipBtn = el("button", {
        "class": "btn btn-ghost btn-clip",
        type: "button",
        "aria-label": "Voir le mini clip de « " + title + " »"
      }, [icon("video"), el("span", { text: "Voir le mini clip" })]);
      clipBtn.addEventListener("click", function () { openClip(track, clipBtn); });
      actions.appendChild(clipBtn);
    }

    // Plateformes : le nom est affiché à côté de l'icône. La liste est repliée
    // sous « Choisir une plateforme » pour garder des cartes courtes sur mobile.
    // Un morceau pas encore sorti n'a pas encore de liens d'écoute à montrer.
    var platforms = el("ul", { "class": "platforms", "aria-label": "Plateformes d'écoute" });
    if (!soon) Object.keys(TRACK_PLATFORMS).forEach(function (key) {
      var url = track.platforms && track.platforms[key];
      if (!isFilled(url)) return; // lien vide = bouton masqué
      var label = TRACK_PLATFORMS[key];
      platforms.appendChild(el("li", {}, [
        el("a", { href: url, "aria-label": "Écouter « " + title + " » sur " + label, title: label },
          [icon(key), el("span", { "class": "platform-name", text: label })])
      ]));
    });
    if (platforms.children.length) {
      var count = platforms.children.length;
      actions.appendChild(el("details", { "class": "platforms-box" }, [
        el("summary", { text: "Choisir une plateforme (" + count + ")" }),
        platforms
      ]));
    }

    var card = el("article", { "class": "track-card" + (soon ? " is-soon" : ""), "data-type": typeKey(track), "data-id": track.id }, [
      coverBox,
      el("div", { "class": "track-body" }, [head, countdown, actions])
    ]);
    externalize(card);
    return card;
  }

  function renderTracks(container, tracks, emptyText) {
    container.innerHTML = "";
    if (!tracks.length) {
      container.appendChild(el("p", { "class": "empty-state", text: emptyText }));
      return;
    }
    tracks.forEach(function (t) { container.appendChild(trackCard(t)); });
    startCountdowns();
  }

  function isSoon(track) { return releaseInfo(track).status === "soon"; }

  /* Les sorties à venir, de la plus proche à la plus lointaine. */
  function upcomingTracks(tracks) {
    // Les sorties sans date passent après celles qui ont un compte à rebours.
    return tracks.filter(isSoon).sort(function (a, b) {
      var da = releaseInfo(a).date, db = releaseInfo(b).date;
      if (da && db) return da - db;
      return da ? -1 : db ? 1 : 0;
    });
  }

  /* Accueil : les N premiers morceaux déjà en écoute (les plus récents en haut). */
  function initLatest(tracks) {
    var box = $("[data-latest]");
    if (!box) return;
    var count = parseInt(box.getAttribute("data-latest"), 10) || 3;
    var out = tracks.filter(function (t) { return !isSoon(t); });
    renderTracks(box, out.slice(0, count), "Les sorties arrivent bientôt.");
  }

  /* Accueil : section « Prochaines sorties », masquée s'il n'y a rien à venir. */
  function initUpcoming(tracks) {
    var box = $("[data-upcoming]");
    if (!box) return;
    var soon = upcomingTracks(tracks);
    var section = box.closest("[data-block]") || box;
    section.hidden = !soon.length;
    if (soon.length) renderTracks(box, soon, "");
  }

  /* Page Musique : discographie complète + filtres + recherche. */
  function initDiscography(tracks) {
    var box = $("[data-discography]");
    if (!box) return;

    var state = { type: "all", query: "" };
    var filterButtons = $$(".filter-btn");
    var search = $("#track-search");
    var counter = $("[data-count]");

    function matchesFilter(track, f) {
      if (f === "all") return true;
      if (f === "soon") return isSoon(track);
      if (f === "out") return !isSoon(track);
      return typeKey(track) === f;
    }

    // Masque les filtres qui ne correspondent à aucun morceau.
    filterButtons.forEach(function (b) {
      var f = b.getAttribute("data-filter");
      if (f !== "all" && !tracks.some(function (t) { return matchesFilter(t, f); })) b.hidden = true;
    });

    function normalize(s) {
      return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    }

    function update() {
      var q = normalize(state.query);
      var list = tracks.filter(function (t) {
        var okQuery = !q || normalize(t.title).indexOf(q) !== -1;
        return matchesFilter(t, state.type) && okQuery;
      });
      // Les sorties à venir sont mises en avant, en haut de la liste.
      list = upcomingTracks(list).concat(list.filter(function (t) { return !isSoon(t); }));
      renderTracks(box, list, "Aucun morceau ne correspond à votre recherche.");
      if (counter) counter.textContent = list.length + (list.length > 1 ? " morceaux" : " morceau");
    }

    filterButtons.forEach(function (b) {
      b.addEventListener("click", function () {
        state.type = b.getAttribute("data-filter");
        filterButtons.forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
        update();
      });
    });

    if (search) search.addEventListener("input", function () { state.query = search.value; update(); });

    update();
  }

  function trackError(err) {
    console.error(err);
    var msg = location.protocol === "file:"
      ? "Les morceaux ne peuvent pas se charger en ouvrant le fichier directement. Lancez un petit serveur local (voir README.md)."
      : "Impossible de charger les morceaux pour le moment.";
    $$("[data-latest], [data-discography]").forEach(function (box) {
      box.innerHTML = "";
      box.appendChild(el("p", { "class": "empty-state", text: msg }));
    });
  }

  /* ---------------------------------------------------------------------- */
  /* Démarrage                                                               */
  /* ---------------------------------------------------------------------- */

  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    externalize(document);

    $$("[data-year]").forEach(function (n) { n.textContent = new Date().getFullYear(); });

    initVoteLinks();

    getJSON(SITE_URL).then(applySite).catch(function (err) { console.error(err); });

    if ($("[data-latest]") || $("[data-discography]")) {
      getJSON(TRACKS_URL)
        .then(function (tracks) {
          if (!Array.isArray(tracks)) throw new Error("tracks.json doit contenir une liste [ ... ]");
          initUpcoming(tracks);
          initLatest(tracks);
          initDiscography(tracks);
        })
        .catch(trackError);
    }
  });
})();
