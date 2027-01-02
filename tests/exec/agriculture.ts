// The brief's agricultural example. Synthetic.
import type { Row } from './harness'

export const dictionary = [
  'variable_name,variable_label,data_type,role,value_labels,missing_codes,valid_min,skip_pattern',
  'plot,Plot,identifier,identifier,,,,',
  'crop,Crop,nominal,analysis,1=Maize; 2=Rice,,,',
  'season,Season,nominal,analysis,1=Main; 2=Second,,,',
  'grows,Grows the crop,binary,analysis,1=Yes; 2=No,,,',
  'area_planted,Area planted (ha),continuous,analysis,,999,0,grows == 1',
  'area_harvested,Area harvested (ha),continuous,analysis,,999,0,grows == 1',
].join('\n')

export const record = {
  key: ['crop', 'plot', 'season'],
  rules: [
    {
      name: 'Harvested above planted',
      condition: 'area_harvested > area_planted',
      reason: 'A harvested area cannot exceed the planted area.',
    },
  ],
}

// 100 records: 15 non-growers, 5 with a missing area (one of them unknown), and
// 4 of the other 80 with more harvested than planted.
export const rows: Row[] = Array.from({ length: 100 }, (_, index) => {
  const grows = index < 85 ? 1 : 2
  const base = {
    plot: Math.floor(index / 2) + 1,
    crop: 1,
    season: (index % 2) + 1,
    grows,
  }

  if (grows === 2) {
    return { ...base, area_planted: null, area_harvested: null }
  }

  return {
    ...base,
    area_planted: index === 80 ? null : 2,
    area_harvested:
      index === 81 ? 999 : index >= 82 ? null : index < 4 ? 2.5 : 1.5,
  }
})
