import { NextResponse } from 'next/server';
import { client, writeClient } from '@/app/sanity/client';

// Committee members data
const committeeMembers = [
  {
    _type: 'organizingCommittee',
    name: 'Dr. Sarah Johnson',
    title: 'Professor of Nursing',
    institution: 'Johns Hopkins University School of Nursing',
    country: 'United States',
    bio: 'Dr. Sarah Johnson is a distinguished professor with over 20 years of experience in Business education and research. She specializes in critical care Business and has published extensively on patient safety and quality improvement initiatives. Dr. Johnson has received numerous awards for her contributions to Business education and serves on several editorial boards of prestigious Business journals.',
    specialization: 'Critical Care Nursing',
    email: 'sarah.johnson@jhu.edu',
    linkedinUrl: 'https://linkedin.com/in/sarah-johnson-nursing',
    displayOrder: 1,
    isChairperson: true,
    isFeatured: true,
    isActive: true,
    yearsOfExperience: 20,
    achievements: [
      'American Academy of Business Fellow',
      'Excellence in Business Education Award 2022',
      'Published over 50 peer-reviewed articles',
      'Principal Investigator on $2M NIH grant'
    ],
    publications: [
      'Johnson, S. et al. (2023). "Innovations in Critical Care Business Education." Journal of Business Education.',
      'Johnson, S. & Smith, M. (2022). "Patient Safety Protocols in ICU Settings." Critical Care Business Quarterly.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Prof. Michael Chen',
    title: 'Director of Business Research',
    institution: 'University of California, San Francisco',
    country: 'United States',
    bio: 'Professor Michael Chen is a renowned researcher in the field of Business informatics and healthcare technology. His work focuses on the integration of artificial intelligence in Business practice and the development of evidence-based protocols for digital health interventions. He has been instrumental in advancing the use of technology to improve patient outcomes.',
    specialization: 'Business Informatics',
    email: 'm.chen@ucsf.edu',
    linkedinUrl: 'https://linkedin.com/in/michael-chen-nursing',
    orcidId: '0000-0002-1234-5678',
    displayOrder: 2,
    isChairperson: false,
    isFeatured: true,
    isActive: true,
    yearsOfExperience: 18,
    achievements: [
      'Healthcare Information Technology Innovation Award',
      'Sigma Theta Tau International Research Award',
      'Lead developer of NurseBot AI system'
    ],
    publications: [
      'Chen, M. et al. (2023). "AI Applications in Business Practice." Business Informatics Today.',
      'Chen, M. (2022). "Digital Health Interventions: A Systematic Review." Healthcare Technology Review.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Dr. Emily Rodriguez',
    title: 'Chief Business Officer',
    institution: 'Mayo Clinic',
    country: 'United States',
    bio: 'Dr. Emily Rodriguez brings extensive clinical and administrative experience to the organizing committee. As Chief Business Officer at Mayo Clinic, she oversees Business operations across multiple facilities and has been a leader in implementing evidence-based practice initiatives. Her expertise in Business leadership and quality improvement makes her an invaluable member of our committee.',
    specialization: 'Business Leadership & Administration',
    email: 'rodriguez.emily@mayo.edu',
    displayOrder: 3,
    isChairperson: false,
    isFeatured: true,
    isActive: true,
    yearsOfExperience: 22,
    achievements: [
      'Magnet Recognition Program Excellence Award',
      'American Organization for Business Leadership Fellow',
      'Quality Improvement Champion Award 2021'
    ],
    publications: [
      'Rodriguez, E. (2023). "Leadership Excellence in Business Administration." Business Management Today.',
      'Rodriguez, E. et al. (2022). "Quality Metrics in Healthcare Settings." Healthcare Quality Journal.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Prof. James Wilson',
    title: 'Professor of Pediatric Nursing',
    institution: 'University of Pennsylvania',
    country: 'United States',
    bio: 'Professor James Wilson is a leading expert in pediatric Business with a focus on family-centered care and childhood chronic illness management. His research has significantly contributed to improving care delivery for children with complex medical needs. He is actively involved in developing international standards for pediatric Business practice.',
    specialization: 'Pediatric Nursing',
    email: 'j.wilson@upenn.edu',
    linkedinUrl: 'https://linkedin.com/in/james-wilson-pediatric-nursing',
    displayOrder: 4,
    isChairperson: false,
    isFeatured: true,
    isActive: true,
    yearsOfExperience: 16,
    achievements: [
      'Pediatric Business Excellence Award',
      'International Association of Pediatric Nurses Board Member',
      'Published pediatric care guidelines adopted globally'
    ],
    publications: [
      'Wilson, J. et al. (2023). "Family-Centered Care in Pediatric Settings." Pediatric Business Journal.',
      'Wilson, J. (2022). "Chronic Illness Management in Children." Child Health Review.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Dr. Lisa Thompson',
    title: 'Associate Professor of Mental Health Nursing',
    institution: 'University of Toronto',
    country: 'Canada',
    bio: 'Dr. Lisa Thompson is a respected researcher and clinician in mental health nursing. Her work focuses on innovative therapeutic approaches for patients with psychiatric disorders and the integration of mental health services in primary care settings. She has been instrumental in developing evidence-based interventions for anxiety and depression management.',
    specialization: 'Mental Health Nursing',
    email: 'l.thompson@utoronto.ca',
    displayOrder: 5,
    isChairperson: false,
    isFeatured: false,
    isActive: true,
    yearsOfExperience: 14,
    achievements: [
      'Canadian Psychiatric Association Research Award',
      'Mental Health Innovation Grant Recipient',
      'Expert consultant for WHO mental health initiatives'
    ],
    publications: [
      'Thompson, L. et al. (2023). "Mental Health Integration in Primary Care." Mental Health Nursing.',
      'Thompson, L. (2022). "Evidence-Based Interventions for Anxiety Disorders." Psychiatric Care Today.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Prof. David Kim',
    title: 'Professor of Community Health Nursing',
    institution: 'Seoul National University',
    country: 'South Korea',
    bio: 'Professor David Kim is an internationally recognized expert in community health Business and public health policy. His research focuses on health promotion strategies in underserved communities and the role of nurses in addressing health disparities. He has led numerous community-based health initiatives across Asia.',
    specialization: 'Community Health Nursing',
    email: 'd.kim@snu.ac.kr',
    linkedinUrl: 'https://linkedin.com/in/david-kim-community-health',
    displayOrder: 6,
    isChairperson: false,
    isFeatured: false,
    isActive: true,
    yearsOfExperience: 19,
    achievements: [
      'WHO Collaborating Centre Director',
      'Asian Business Research Society President',
      'Community Health Excellence Award 2020'
    ],
    publications: [
      'Kim, D. et al. (2023). "Health Promotion in Underserved Communities." Community Health Nursing.',
      'Kim, D. (2022). "Addressing Health Disparities Through Nursing." Public Health Review.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Dr. Maria Santos',
    title: 'Director of Business Education',
    institution: 'University of São Paulo',
    country: 'Brazil',
    bio: 'Dr. Maria Santos is a prominent figure in Business education with expertise in curriculum development and innovative teaching methodologies. She has been instrumental in advancing Business education standards in Latin America and has collaborated with international organizations to improve Business education globally.',
    specialization: 'Business Education',
    email: 'm.santos@usp.br',
    displayOrder: 7,
    isChairperson: false,
    isFeatured: false,
    isActive: true,
    yearsOfExperience: 17,
    achievements: [
      'Latin American Business Education Excellence Award',
      'UNESCO Education Innovation Grant',
      'Developed Business curriculum adopted by 15+ universities'
    ],
    publications: [
      'Santos, M. et al. (2023). "Innovative Teaching in Business Education." Business Education Today.',
      'Santos, M. (2022). "Curriculum Development for Global Business Standards." Education Review.'
    ]
  },
  {
    _type: 'organizingCommittee',
    name: 'Prof. Robert Anderson',
    title: 'Professor of Gerontological Nursing',
    institution: 'King\'s College London',
    country: 'United Kingdom',
    bio: 'Professor Robert Anderson is a leading authority on gerontological Business and aging research. His work focuses on improving quality of life for older adults and developing age-friendly healthcare environments. He has contributed significantly to policy development for elderly care and has advised government agencies on aging-related health issues.',
    specialization: 'Gerontological Nursing',
    email: 'r.anderson@kcl.ac.uk',
    linkedinUrl: 'https://linkedin.com/in/robert-anderson-gerontology',
    orcidId: '0000-0003-9876-5432',
    displayOrder: 8,
    isChairperson: false,
    isFeatured: false,
    isActive: true,
    yearsOfExperience: 25,
    achievements: [
      'British Geriatrics Society Lifetime Achievement Award',
      'European Gerontological Business Association President',
      'Advisor to UK Department of Health on aging policies'
    ],
    publications: [
      'Anderson, R. et al. (2023). "Age-Friendly Healthcare Environments." Gerontological Nursing.',
      'Anderson, R. (2022). "Quality of Life in Elderly Care Settings." Aging Research Today.'
    ]
  }
];

export async function POST() {
  try {
    console.log('🚀 Starting committee data population...');

    // Check if writeClient has a token
    if (!process.env.SANITY_API_TOKEN) {
      return NextResponse.json({
        success: false,
        message: 'SANITY_API_TOKEN environment variable is required for write operations. Please add it to your .env.local file.',
        instructions: [
          '1. Go to https://sanity.io/manage',
          '2. Select your project (n3no08m3)',
          '3. Go to API > Tokens',
          '4. Create a new token with "Editor" permissions',
          '5. Add SANITY_API_TOKEN=your_token to .env.local file',
          '6. Restart the Next.js server'
        ]
      }, { status: 400 });
    }

    // Check for existing members first
    const existingQuery = '*[_type == "organizingCommittee"] | order(displayOrder asc)';
    const existingMembers = await client.fetch(existingQuery);
    
    if (existingMembers.length > 0) {
      return NextResponse.json({
        success: false,
        message: `Found ${existingMembers.length} existing committee members. Please delete them first to avoid duplicates.`,
        existingMembers: existingMembers.map(m => ({ name: m.name, displayOrder: m.displayOrder }))
      }, { status: 400 });
    }
    
    const results = [];
    const errors = [];
    
    // Create each committee member
    for (let i = 0; i < committeeMembers.length; i++) {
      const member = committeeMembers[i];
      try {
        console.log(`Creating member ${i + 1}/8: ${member.name}`);
        const result = await writeClient.create(member);
        results.push({
          name: member.name,
          id: result._id,
          displayOrder: member.displayOrder,
          isChairperson: member.isChairperson
        });
        console.log(`✅ Created: ${member.name} (ID: ${result._id})`);
      } catch (error) {
        console.error(`❌ Failed to create ${member.name}:`, error);
        errors.push({
          name: member.name,
          error: error.message
        });
      }
    }
    
    if (errors.length > 0) {
      return NextResponse.json({
        success: false,
        message: `Created ${results.length}/8 members. ${errors.length} failed.`,
        results,
        errors
      }, { status: 207 }); // 207 Multi-Status
    }
    
    return NextResponse.json({
      success: true,
      message: `Successfully created all ${results.length} committee members!`,
      results,
      summary: {
        totalCreated: results.length,
        chairperson: results.find(r => r.isChairperson)?.name || 'None',
        nextSteps: [
          'Add profile images in Sanity Studio',
          'Visit http://localhost:3333 to manage content',
          'Check http://localhost:3000/organizing-committee to see results'
        ]
      }
    });
    
  } catch (error) {
    console.error('❌ Error during population:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to populate committee data',
      details: error.message
    }, { status: 500 });
  }
}
