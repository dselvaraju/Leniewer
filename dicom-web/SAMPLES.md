# Sample studies: real, public, de-identified images

Leniewer's development archive and hosted demo include a small set of real clinical images next
to the synthetic fixtures, so CT, PET/CT, X-ray (CR and DX), MR, mammography and ultrasound can be
read on genuine data. Every image comes from a public collection of
[The Cancer Imaging Archive (TCIA)](https://www.cancerimagingarchive.net/), de-identified by TCIA
under DICOM PS3.15 Annex E, and is distributed under a Creative Commons Attribution licence that
allows redistribution with credit.

The files are **not committed**. `scripts/fetch-samples.py` downloads them over HTTPS from the
[NCI Imaging Data Commons](https://imaging.datacommons.cancer.gov/) public bucket (no account
needed) into `samples-cache/`, and refuses any file that is not part of the listed series or is
not marked `PatientIdentityRemoved = YES`. The list, with series UIDs and bucket locations, is in
[`manifest.json`](manifest.json).

```bash
pnpm samples:fetch     # download into samples-cache/ (about 400 MB)
pnpm samples:load      # download if needed, then load into the local Orthanc
```

## What is included

| Patient (de-identified ID) | Study | Series | Collection | Licence |
| --- | --- | --- | --- | --- |
| ACRIN-NSCLC-FDG-PET-028 | Chest X-ray | CR, 1 image | ACRIN-NSCLC-FDG-PET | CC BY 3.0 |
| ACRIN-NSCLC-FDG-PET-028 | Chest CT with contrast | CT, 109 images, 3 mm | ACRIN-NSCLC-FDG-PET | CC BY 3.0 |
| ACRIN-NSCLC-FDG-PET-028 | PET/CT, follow-up (current) | CT 239 images, PET AC 239 images | ACRIN-NSCLC-FDG-PET | CC BY 3.0 |
| ACRIN-NSCLC-FDG-PET-028 | PET/CT, baseline (prior) | CT 239 images, PET AC 239 images | ACRIN-NSCLC-FDG-PET | CC BY 3.0 |
| ReMIND-046 | Brain MR, pre-op | 3D T1 post-contrast 192, T2 FLAIR 34 | ReMIND | CC BY 4.0 |
| A670367 | Chest X-ray | DX, portable AP, 1 image | COVID-19-NY-SBU | CC BY 4.0 |
| MSB-06433 | Chest ultrasound (thoracentesis) | US, 8 images | CMB-LCA | CC BY 4.0 |
| D1-0463 | Mammogram | MG, 2 views | CMMD | CC BY 4.0 |

The ACRIN patient is from a lung cancer FDG-PET trial: a chest radiograph and a diagnostic
contrast chest CT at diagnosis, then a baseline and a follow-up whole-body PET/CT, so
current-versus-prior comparison and PET/CT fusion (with SUV) work on real data. Study
dates are the shifted dates TCIA assigns during de-identification (for example 1960), not real
dates.

In the hosted demo the two PET/CT studies are trimmed to a chest slab of about 90 slices each (the
`demo.z` table range in the manifest) to keep the site quick to load; the local Orthanc gets the
full whole-body series.

## Attribution

Use of these images requires citing the collection and TCIA (each DOI page gives the
collection's exact citation text). Leniewer does not claim any
diagnostic finding on them, and they must not be used to identify anyone.

- **ACRIN-NSCLC-FDG-PET**: Kinahan P, Muzi M, Bialecki B, Herman B, Coombs L. *Data from the
  ACRIN 6668 Trial NSCLC-FDG-PET*. The Cancer Imaging Archive, 2019.
  https://doi.org/10.7937/tcia.2019.30ilqfcl. Licence: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- **ReMIND**: *The Brain Resection Multimodal Imaging Database (ReMIND)*. The Cancer Imaging
  Archive, 2023. https://doi.org/10.7937/3rag-d070. Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **COVID-19-NY-SBU**: *Stony Brook University COVID-19 Positive Cases*. The Cancer Imaging
  Archive, 2021. https://doi.org/10.7937/tcia.bbag-2923. Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **CMB-LCA**: *Cancer Moonshot Biobank – Lung Cancer Collection*. The Cancer Imaging Archive.
  https://doi.org/10.7937/3cx3-s132. Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **CMMD**: Cui C, Li L, Cai H, et al. *The Chinese Mammography Database (CMMD)*. The Cancer
  Imaging Archive, 2021. https://doi.org/10.7937/tcia.eqde-4b16. Licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **TCIA**: Clark K, Vendt B, Smith K, et al. The Cancer Imaging Archive (TCIA): Maintaining and
  Operating a Public Information Repository. *J Digit Imaging* 2013;26(6):1045–1057.
  https://doi.org/10.1007/s10278-013-9622-7
- **Imaging Data Commons** (download source): Fedorov A, et al. National Cancer Institute
  Imaging Data Commons: Toward Transparency, Reproducibility, and Scalability in Imaging
  Artificial Intelligence. *RadioGraphics* 2023;43(12):e230180. https://doi.org/10.1148/rg.230180

## Adding a sample

Only add series that are (1) from a public collection that is already de-identified, (2) under
a licence that allows redistribution (CC BY 3.0/4.0; not CC BY-NC for the public demo, and never
"limited access" collections), and (3) small enough for the demo (a few tens of MB, or give it a
`demo.z` slab). Find the series with [`idc-index`](https://pypi.org/project/idc-index/)
(`pip install idc-index`; its table has `license_short_name`, `series_size_MB` and
`series_aws_url`), add an entry to `manifest.json` with the collection's DOI and licence, and
update the tables above. Never add data that came from a hospital, a colleague or a patient.
