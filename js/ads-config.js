/**
 * Active network: "adsterra".
 * Adsterra Native Banner and Social Bar are the current ad units.
 */
window.SITE_ADS = {
  network: 'adsterra',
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
