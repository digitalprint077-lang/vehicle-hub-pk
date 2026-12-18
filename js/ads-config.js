/**
 * Active network: "adsterra" or "adsense".
 *
 * Adsterra is on while AdSense is paused. To switch back:
 *   1. Set network to "adsense"
 *   2. Put the AdSense head script back on every page (or leave ads-render to inject it)
 *   3. Set adsense.enabled true and paste slot IDs when you want fixed units
 */
window.SITE_ADS = {
  network: 'adsterra',
  adsense: {
    enabled: false,
    client: 'ca-pub-7023406601971230',
    slots: {
      top: '',
      inarticle: '',
      sidebar: '',
      footer: ''
    }
  },
  adsterra: {
    enabled: true,
    /* Native Banner — one container id per page (top slot). */
    native: {
      script: 'https://bauval.org/21/3fc1956dd77c75039749479dda5ea06f',
      containerId: 'container-3fc1956dd77c75039749479dda5ea06f'
    },
    /* Social Bar — site-wide, loaded once near </body>. */
    socialBar: {
      script: 'https://bauval.org/14/a65e476a7bc106b3da3caf09b5edc1da'
    }
  }
};
