/**
 * BLACKORANGE PORTFOLIO - MAIN CONTROLLER (DENNIS SHEM O. LIMO)
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  function buildProjectTagRows(stack) {
    const items = (stack || []).slice(0, 4).map(tag =>
      `<span class="px-2.5 py-1 bg-white border border-zinc-200">${escapeHtml(tag)}</span>`
    );
    if ((stack || []).length > 4) {
      items.push(`<span class="bg-white border border-zinc-200">+${stack.length - 4}</span>`);
    }
    const split = Math.ceil(items.length / 2);
    const rows = [items.slice(0, split), items.slice(split)];
    return `<div class="project-tags">${rows.map(row =>
      `<div class="project-tags-row">${row.join('')}</div>`
    ).join('')}</div>`;
  }

  function balanceStaticProjectTags() {
    document.querySelectorAll('#projects-grid .project-card').forEach(card => {
      const footer = card.lastElementChild;
      const tags = footer?.firstElementChild;
      if (!tags || tags.classList.contains('project-actions')) return;
      const items = Array.from(tags.children);
      if (!items.length || items[0].classList.contains('project-tags-row')) return;
      const split = Math.ceil(items.length / 2);
      const rows = [items.slice(0, split), items.slice(split)].map(row => {
        const element = document.createElement('div');
        element.className = 'project-tags-row';
        element.append(...row);
        return element;
      });
      tags.classList.add('project-tags');
      tags.replaceChildren(...rows);
    });
  }
  balanceStaticProjectTags();

  async function loadTechMarquee() {
    const strip = document.querySelector('.tech-marquee');
    const track = strip?.querySelector('.tech-marquee-track');
    if (!track) return;
    try {
      const response = await fetch('/api/skills');
      const data = await response.json();
      if (!response.ok || !data.success || !Array.isArray(data.skills)) return;
      const skills = data.skills.filter(skill => skill.icon_svg);
      if (!skills.length) return;
      const group = document.createElement('div');
      group.className = 'tech-marquee-group';
      const techColors = [
        [/python/i, '#3776ab'], [/sql|postgres/i, '#336791'],
        [/scikit/i, '#d97706'], [/tensorflow/i, '#e87500'],
        [/power bi/i, '#b88700'], [/tableau/i, '#2878a5'],
        [/pandas/i, '#6846a5'], [/ocr/i, '#0f766e'],
        [/web/i, '#e34f26'], [/cisco/i, '#087da5'],
        [/jupyter/i, '#d66b19'], [/cloud|render/i, '#6254c7']
      ];
      skills.forEach(skill => {
        const mark = document.createElement('span');
        mark.className = 'tech-marquee-mark';
        const color = techColors.find(([pattern]) => pattern.test(skill.name || ''));
        mark.style.setProperty('--tech-color', color ? color[1] : '#52525b');
        mark.innerHTML = skill.icon_svg;
        group.appendChild(mark);
      });
      track.replaceChildren(group, group.cloneNode(true));
      strip.hidden = false;
    } catch (error) {
      // Leave the decorative strip hidden if the skills are unavailable.
    }
  }
  loadTechMarquee();

  // ==========================================================================
  // 1. NAVIGATION DRAWER
  // ==========================================================================
  const menuToggle = document.getElementById('menuToggle');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');
  const drawerNavLinks = document.querySelectorAll('.drawer-nav-link');

  function openDrawer() {
    drawerBackdrop.classList.add('active');
    document.documentElement.classList.add('no-scroll');
    document.body.classList.add('no-scroll');
  }

  function closeDrawer() {
    drawerBackdrop.classList.remove('active');
    document.documentElement.classList.remove('no-scroll');
    document.body.classList.remove('no-scroll');
  }

  if (menuToggle) menuToggle.addEventListener('click', openDrawer);
  if (drawerCloseBtn) drawerCloseBtn.addEventListener('click', closeDrawer);

  if (drawerBackdrop) {
    drawerBackdrop.addEventListener('click', (e) => {
      if (e.target === drawerBackdrop) closeDrawer();
    });
  }

  drawerNavLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId && targetId.startsWith('#')) {
        e.preventDefault();
        closeDrawer();
        setTimeout(() => {
          const targetEl = document.querySelector(targetId);
          if (targetEl) {
            const topOffset = targetEl.getBoundingClientRect().top + window.pageYOffset - 30;
            window.scrollTo({
              top: topOffset,
              behavior: 'smooth'
            });
          }
        }, 180);
      } else {
        closeDrawer();
      }
    });
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDrawer();
      closeModal();
    }
  });

  // ==========================================================================
  // 2. SMOOTH SCROLLING
  // ==========================================================================
  const scrollIndicator = document.getElementById('scrollIndicator');
  if (scrollIndicator) {
    scrollIndicator.addEventListener('click', () => {
      const aboutSection = document.getElementById('about');
      if (aboutSection) {
        const topOffset = aboutSection.getBoundingClientRect().top + window.pageYOffset - 30;
        window.scrollTo({
          top: topOffset,
          behavior: 'smooth'
        });
      }
    });
  }

  // Universal smooth scroll for internal anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (!href || href === '#' || this.classList.contains('drawer-nav-link')) return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const topOffset = target.getBoundingClientRect().top + window.pageYOffset - 30;
        window.scrollTo({
          top: topOffset,
          behavior: 'smooth'
        });
      }
    });
  });

  // ==========================================================================
  // 3. TOAST NOTIFICATIONS
  // ==========================================================================
  const toastContainer = document.getElementById('toastContainer');
  let toastTimeout;

  function showToast(message, icon = '✓') {
    if (!toastContainer) return;

    toastContainer.innerHTML = '';
    clearTimeout(toastTimeout);

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span style="color: var(--primary-orange); font-size: 1.1rem; font-weight: bold;">${icon}</span> <span>${message}</span>`;
    
    toastContainer.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  // ==========================================================================
  // 4. ABOUT PHOTO COLOR TOGGLE
  // ==========================================================================
  const aboutPhotoCard = document.getElementById('aboutPhotoCard');
  if (aboutPhotoCard) {
    aboutPhotoCard.addEventListener('click', () => {
      aboutPhotoCard.classList.toggle('color-mode');
      const isColor = aboutPhotoCard.classList.contains('color-mode');
      showToast(isColor ? 'Photo switched to Full Color mode' : 'Photo switched to Classic Monochrome', '📷');
    });
  }

  // ==========================================================================
  // 5. MODAL HANDLER
  // ==========================================================================
  const modalOverlay = document.getElementById('modalOverlay');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalCloseBtn = document.getElementById('modalCloseBtn');

  function openModal(title, htmlContent) {
    if (!modalOverlay) return;
    modalTitle.textContent = title;
    modalBody.innerHTML = htmlContent;
    modalOverlay.classList.add('active');
    document.documentElement.classList.add('no-scroll');
    document.body.classList.add('no-scroll');
  }

  function closeModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove('active');
    document.documentElement.classList.remove('no-scroll');
    document.body.classList.remove('no-scroll');
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  // ==========================================================================
  // 6. RESUME / CV MODAL
  // ==========================================================================
  const resumeModalButtons = document.querySelectorAll('.js-open-resume, #resumeModalBtn');
  if (resumeModalButtons.length > 0) {
    const openResumeModal = async () => {
      openModal('Curriculum Vitae', '<p style="color:#52525b">Loading your current profile from the portfolio database…</p>');
      logEvent('cv_view', 'Curriculum Vitae Modal');
      try {
        const responses = await Promise.all([
          fetch('/api/profile'), fetch('/api/work-experience'),
          fetch('/api/credentials'), fetch('/api/projects'), fetch('/api/skills')
        ]);
        const data = await Promise.all(responses.map(response => response.json()));
        if (responses.some(response => !response.ok) || data.some(item => !item.success)) {
          throw new Error('CV information could not be loaded.');
        }
        const profile = data[0].profile || {};
        const experiences = data[1].entries || [];
        const credentials = data[2].credentials || [];
        const projects = data[3].projects || [];
        const skills = data[4].skills || [];
        const section = (title, body) => body
          ? `<section><h5 class="cv-section-title">${title}</h5>${body}</section>`
          : '';
        const safeUrl = value => {
          try {
            const url = new URL(value, window.location.origin);
            return ['http:', 'https:'].includes(url.protocol) ? escapeHtml(url.href) : '';
          } catch (error) {
            return '';
          }
        };
        const credentialList = credentials.map(item =>
          `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.institution)}${item.period ? ` (${escapeHtml(item.period)})` : ''}</li>`
        ).join('');
        const experienceList = experiences.map(item =>
          `<article class="cv-entry"><h6>${escapeHtml(item.role)} <span>· ${escapeHtml(item.period)}</span></h6><p class="cv-entry-meta">${escapeHtml(item.organization)}${item.location ? ` · ${escapeHtml(item.location)}` : ''}</p><p>${escapeHtml(item.description)}</p></article>`
        ).join('');
        const projectList = projects.map(item => {
          const url = safeUrl(item.live_url);
          return `<li><strong>${escapeHtml(item.title)}</strong> — ${escapeHtml(item.subtitle || item.description)}${url ? ` <a href="${url}" target="_blank" rel="noopener">View ↗</a>` : ''}</li>`;
        }).join('');
        const skillsList = skills.map(item => escapeHtml(item.name)).join(' · ');
        const email = escapeHtml(profile.email || '');
        const cvContent = `
          <div class="cv-content">
            <header class="cv-header">
              <h2>${escapeHtml(profile.full_name || 'Curriculum Vitae')}</h2>
              <p class="cv-role">${escapeHtml(profile.title || '')}</p>
              <p>${escapeHtml(profile.location || '')}${email ? ` · <a href="mailto:${email}">${email}</a>` : ''}${profile.phone ? ` · ${escapeHtml(profile.phone)}` : ''}</p>
            </header>
            ${section('Professional Summary', profile.bio_long || profile.bio_short ? `<p>${escapeHtml(profile.bio_long || profile.bio_short)}</p>` : '')}
            ${section('Professional Experience', experienceList)}
            ${section('Selected Projects', projectList ? `<ul class="cv-project-list">${projectList}</ul>` : '')}
            ${section('Education & Certifications', credentialList ? `<ul class="cv-project-list">${credentialList}</ul>` : '')}
            ${section('Technical Skills', skillsList ? `<p>${skillsList}</p>` : '')}
            <button class="cv-print-action" type="button" onclick="window.print()">Print or Save as PDF</button>
          </div>
        `;
        modalTitle.textContent = `Curriculum Vitae — ${profile.full_name || 'Dennis Shem O. Limo'}`;
        modalBody.innerHTML = cvContent;
      } catch (error) {
        modalBody.textContent = error.message || 'CV information could not be loaded.';
      }
    };

    resumeModalButtons.forEach((btn) => {
      btn.addEventListener('click', openResumeModal);
    });
  }

  // ==========================================================================
  // 7. KEY PROJECTS & DYNAMIC CMS SYNC
  // ==========================================================================
  const projectsData = {
    orbitiq: {
      title: 'OrbitIQ — KCSE Results & University Placement Advisor',
      category: 'Solo Project • Deployed on Render',
      url: 'https://orbitiq-cic0.onrender.com',
      stack: ['Python', 'OCR Computer Vision', 'KUCCPS Calculation Engine', 'Jupyter', 'HTML/CSS', 'Render'],
      desc: `
        Engineered an end-to-end university advisory tool that streamlines student qualification evaluation:
        <ul style="margin: 0.8rem 0 0.8rem 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; color: #52525b;">
          <li>Automated OCR pipeline extracting subject grades from KCSE slip photos to populate student records seamlessly.</li>
          <li>Engineered KUCCPS cluster point calculation engine across diverse course categories based on extracted results.</li>
          <li>Built dynamic course-matching logic and automated PDF generation producing tailored student advisory reports.</li>
        </ul>
      `
    },
    loan: {
      title: 'Business Loan Application Platform',
      category: 'Commercial SaaS Target • Team Project',
      url: 'https://menace.pythonanywhere.com',
      stack: ['Python', 'RBAC Security', 'Session Management', 'Audit Logging', 'PythonAnywhere', 'HTML5'],
      desc: `
        Co-developed a secure microfinance loan management platform designed for commercial SaaS deployment:
        <ul style="margin: 0.8rem 0 0.8rem 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; color: #52525b;">
          <li>Architected role-based access control (RBAC) enabling Loan Officers to securely process client applications.</li>
          <li>Implemented strict session security protocols, including automated session reset on window/browser termination.</li>
          <li>Developed backend approval logic in Python with audit-ready action tracking alongside responsive interfaces.</li>
        </ul>
      `
    },
    ksu: {
      title: 'Koitalel Samoei University Portal',
      category: 'Freelance Project • Live Administrative System',
      url: 'https://ksu-5wmg.onrender.com',
      stack: ['Python Full-Stack', 'Admin CMS Engine', 'Dynamic RBAC', 'Render', 'Responsive Web'],
      desc: `
        Comprehensive institutional portal for Koitalel Samoei University:
        <ul style="margin: 0.8rem 0 0.8rem 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; color: #52525b;">
          <li>Developing both the public client-facing portal and administrative management system.</li>
          <li>Building dynamic admin panel capabilities for secure content editing, role management, and operational workflows.</li>
          <li>Ensuring high availability, mobile responsiveness, and intuitive navigation for staff and prospective students.</li>
        </ul>
      `
    },
    dengue: {
      title: 'Dengue Fever Clinical Data Analysis',
      category: 'Clinic Client Project • 1-Year Longitudinal Study',
      url: null,
      stack: ['Python', 'Pandas', 'Power BI', 'Seaborn', 'Statistical Modeling', 'Healthcare Analytics'],
      desc: `
        Led clinical data analysis on longitudinal healthcare datasets over a 1-year duration to assist medical decision-making:
        <ul style="margin: 0.8rem 0 0.8rem 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; color: #52525b;">
          <li>Tracked dengue fever case trends, seasonal infection patterns, and patient demographic risk profiles.</li>
          <li>Generated rigorous statistical reports and visual dashboards enabling medical staff to make informed, data-driven decisions.</li>
          <li>Cleaned and imputed large-scale clinical records to maintain high predictive data integrity.</li>
        </ul>
      `
    }
  };

  const dynamicProjectsMap = {};
  const dynamicBlogsMap = {};

  function bindProjectDetailButtons() {
    document.querySelectorAll('.btn-work-live[data-project]').forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute('data-project');
        const project = dynamicProjectsMap[key] || projectsData[key];
        if (!project) return;

        const stackArray = Array.isArray(project.stack) ? project.stack : (project.stack_list || (project.tech_stack ? project.tech_stack.split(',') : []));

        const content = `
          <div style="display: flex; flex-direction: column; gap: 1.2rem;">
            <div style="font-size: 0.78rem; font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #FF5500; text-transform: uppercase; letter-spacing: 0.06em;">
              ${escapeHtml(project.category || '')}
            </div>
            <div style="font-size: 0.95rem; color: #3f3f46; line-height: 1.65;">${project.desc || escapeHtml(project.description || '')}</div>
            <div>
              <span style="font-size: 0.78rem; font-family: 'JetBrains Mono', monospace; font-weight: 600; color: #FF5500; text-transform: uppercase; letter-spacing: 0.06em;">Tech Stack</span>
              <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.5rem;">
                ${stackArray.map(s => `<span style="background: rgba(255,85,0,0.08); color: #FF5500; border: 1px solid rgba(255,85,0,0.25); padding: 4px 10px; border-radius: 999px; font-family: 'JetBrains Mono', monospace; font-size: 0.75rem; font-weight: 500;">${escapeHtml(s.trim())}</span>`).join('')}
              </div>
            </div>
            <div style="margin-top: 1rem; display: flex; gap: 0.75rem; flex-wrap: wrap;">
              ${project.url || project.live_url ? `<a href="${escapeHtml(project.url || project.live_url)}" target="_blank" rel="noopener" class="btn-primary js-track-project" data-url="${escapeHtml(project.url || project.live_url)}" style="font-size: 0.86rem; padding: 0.6rem 1.4rem;">Launch Live System ↗</a>` : ''}
              <button type="button" class="js-close-modal" style="padding: 0.6rem 1.4rem; background: #f4f4f5; color: #18181b; border: 1px solid #d4d4d8; border-radius: 999px; font-weight: 600; font-size: 0.86rem; cursor: pointer;">
                Close
              </button>
            </div>
          </div>
        `;

        openModal(project.title, content);
        const closeBtn = modalBody.querySelector('.js-close-modal');
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        const trackLink = modalBody.querySelector('.js-track-project');
        if (trackLink) trackLink.addEventListener('click', () => logEvent('project_click', trackLink.getAttribute('data-url')));
      };
    });
  }

  // Initial binding for pre-rendered projects
  bindProjectDetailButtons();

  // ==========================================================================
  // 8. BLOG POSTS READER & DYNAMIC BLOGS
  // ==========================================================================
  const blogPostsData = {
    ocr: {
      title: 'Engineering an Automated OCR Pipeline for Exam Slip Digitization',
      date: 'Technical Case Study',
      readTime: '6 min read',
      content: `
        <p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">
          In building <strong>OrbitIQ</strong>, our primary bottleneck was manual data entry: students typing dozens of individual KCSE grades led to frequent input errors and skewed university cluster calculations.
        </p>
        <p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">
          By architecting an automated <strong>Optical Character Recognition (OCR) pipeline</strong> using computer vision pre-processing (deskewing, adaptive thresholding, and ROI isolation), we automated grade extraction directly from photos taken with mobile phones.
        </p>
        <h4 style="color: #FF5500; font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.06em; margin: 1.2rem 0 0.5rem 0;">Key Takeaway:</h4>
        <p style="color: #52525b; line-height: 1.6;">
          Robust preprocessing (noise reduction and contrast enhancement) before feeding images into the OCR engine improved character confidence by over 38% on low-quality smartphone captures.
        </p>
      `
    },
    security: {
      title: 'Architecting RBAC and Strict Session Security for Commercial SaaS',
      date: 'Architecture & Security',
      readTime: '5 min read',
      content: `
        <p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">
          In financial microfinance platforms, user permission leaks represent catastrophic compliance risks. In the Business Loan Application Platform, we designed a zero-trust <strong>Role-Based Access Control (RBAC)</strong> model.
        </p>
        <p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">
          Every endpoint verifies granular permission tokens on the server rather than trusting client-side flags. Furthermore, we implemented aggressive session termination upon window close or tab defocus to protect sensitive borrower financial records.
        </p>
        <h4 style="color: #FF5500; font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.06em; margin: 1.2rem 0 0.5rem 0;">Key Takeaway:</h4>
        <p style="color: #52525b; line-height: 1.6;">
          Never rely on client-side state for authorization. Security in SaaS requires server-side permission trees combined with automated audit trails for every state change.
        </p>
      `
    },
    healthcare: {
      title: 'Tracking Clinical Infection Trends: Longitudinal Healthcare Analytics',
      date: 'Data Science & Health',
      readTime: '7 min read',
      content: `
        <p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">
          During our 1-year clinical study on Dengue fever infection dynamics, we synthesized longitudinal patient metrics to forecast outbreak peaks.
        </p>
        <p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">
          Using Python (Pandas and Seaborn) alongside interactive Power BI reporting dashboards, medical personnel could monitor infection clusters in real time, shifting resource allocation proactively ahead of epidemic spikes.
        </p>
        <h4 style="color: #FF5500; font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.06em; margin: 1.2rem 0 0.5rem 0;">Key Takeaway:</h4>
        <p style="color: #52525b; line-height: 1.6;">
          Data analysis in healthcare is only as valuable as its clinical interpretability. Visual dashboards designed with medical workflows in mind drove tangible improvements in early intervention response times.
        </p>
      `
    }
  };

  function bindBlogCardClicks() {
    document.querySelectorAll('.blog-card').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest('.blog-card-share')) {
          e.stopPropagation();
          if (navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href);
            showToast(`Article link copied to clipboard!`, '🔗');
          } else {
            showToast(`Link ready to share!`, '🔗');
          }
          return;
        }

        const postKey = card.getAttribute('data-blog');
        const post = dynamicBlogsMap[postKey] || blogPostsData[postKey];
        if (!post) return;

        let formattedContent = post.content || '';
        if (!formattedContent.includes('<p>') && !formattedContent.includes('<div>')) {
          formattedContent = formattedContent.split('\n\n').map(para => `<p style="color: #3f3f46; line-height: 1.75; margin-bottom: 1.1rem;">${escapeHtml(para)}</p>`).join('');
        }

        const modalHtml = `
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            <div style="display: flex; gap: 1rem; font-size: 0.82rem; color: var(--text-muted); margin-bottom: 0.5rem; flex-wrap: wrap;">
              <span>📅 ${escapeHtml(post.date || post.date_str || '')}</span>
              <span>⏱️ ${escapeHtml(post.readTime || post.read_time || '5 min read')}</span>
              ${post.category ? `<span style="color: var(--primary-orange); font-weight: 600;">🏷️ ${escapeHtml(post.category)}</span>` : ''}
            </div>
            ${post.image_url ? `<img src="${escapeHtml(post.image_url)}" style="width: 100%; max-height: 240px; object-fit: cover; border-radius: 8px; margin-bottom: 0.5rem;" alt="${escapeHtml(post.title)}">` : ''}
            <div>${formattedContent}</div>
          </div>
        `;

        openModal(post.title, modalHtml);
      };
    });
  }

  // Initial binding for pre-rendered blogs
  bindBlogCardClicks();

  function renderProjectSkeletons(grid) {
    grid.setAttribute('aria-busy', 'true');
    grid.replaceChildren(...Array.from({ length: 3 }, () => {
      const card = document.createElement('article');
      card.className = 'project-skeleton';
      card.setAttribute('aria-hidden', 'true');
      card.innerHTML = `
        <div class="project-skeleton-thumb"></div>
        <div class="project-skeleton-body">
          <span class="project-skeleton-line short"></span>
          <span class="project-skeleton-line title"></span>
          <span class="project-skeleton-line"></span>
          <span class="project-skeleton-line medium"></span>
        </div>
        <div class="project-skeleton-footer">
          <div class="project-skeleton-tags"><i></i><i></i><i></i></div>
          <div class="project-skeleton-actions"><i></i><i></i></div>
        </div>`;
      return card;
    }));
  }

  // ==========================================================================
  // DYNAMIC CMS SYNC (FETCH FROM FLASK API)
  // ==========================================================================
  async function syncDynamicContent() {
    try {
      // 1. Projects: render only database results, with skeletons while waiting.
      const worksGrid = document.getElementById('projects-grid');
      try {
        const projRes = await fetch('/api/projects', { cache: 'no-store' });
        if (!projRes.ok) throw new Error(`Projects request failed (${projRes.status})`);
        const projData = await projRes.json();
        if (!projData.success || !Array.isArray(projData.projects)) {
          throw new Error('Projects response was invalid');
        }

        if (worksGrid) {
          worksGrid.setAttribute('aria-busy', 'false');
          worksGrid.replaceChildren();
          Object.keys(dynamicProjectsMap).forEach(key => delete dynamicProjectsMap[key]);
          if (projData.projects.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'col-span-full border border-zinc-200 bg-zinc-100/70 px-6 py-8 text-center text-sm text-zinc-600';
            empty.textContent = 'Published projects will appear here.';
            worksGrid.appendChild(empty);
          } else {
            projData.projects.forEach((p, idx) => {
              const key = 'proj_' + p.id;
              dynamicProjectsMap[key] = p;
              const num = String(idx + 1).padStart(2, '0');

              const row = document.createElement('article');
              row.className = 'project-card group border border-zinc-200 bg-[#FAFAFA] hover:border-zinc-900 transition-colors duration-300 flex flex-col justify-between';
              row.dataset.category = /data|machine learning|analytics|statistics/i.test(p.category || '') ? 'data' : 'systems';
              row.innerHTML = `
                <div>
                  <div class="project-thumbnail relative h-56 w-full overflow-hidden bg-zinc-100 border-b border-zinc-200">
                    <img src="${escapeHtml(p.image_url || 'assets/images/blog-1.jpg')}" alt="" loading="lazy" decoding="async" fetchpriority="low" class="project-thumbnail-image" onerror="this.onerror=null;this.src='assets/images/blog-1.jpg'">
                    <span class="absolute bottom-3 right-3 bg-zinc-900 text-white px-2 py-1 font-mono text-xs">${num}</span>
                  </div>
                  <div class="p-6 sm:p-8">
                    <div class="font-mono-tech text-[11px] uppercase tracking-[0.12em] text-[#FF5500] mb-2">${escapeHtml(p.category || 'Featured Work')}</div>
                    <h3 class="font-display text-3xl sm:text-[2.15rem] uppercase tracking-tight text-zinc-900 leading-[1.02] mb-3">${escapeHtml(p.title)}</h3>
                    <p class="text-sm sm:text-[15px] text-zinc-600 leading-relaxed">${escapeHtml(p.subtitle || (p.description || '').slice(0, 180))}</p>
                  </div>
                </div>
                <div class="project-card-footer border-t border-zinc-200/80">
                  ${buildProjectTagRows(p.stack_list || [])}
                  <div class="project-actions">
                  <button class="btn-work-live inline-flex items-center gap-2 bg-zinc-900 text-white hover:bg-[#FF5500] transition-colors px-5 py-3 text-xs font-mono uppercase tracking-[0.1em]" data-project="${key}">Case Details +</button>
                  ${p.live_url ? `<a href="${escapeHtml(p.live_url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 border border-zinc-300/80 bg-white hover:border-[#FF5500] hover:text-[#FF5500] transition-colors px-5 py-3 text-xs font-mono uppercase tracking-[0.1em] text-zinc-900">Visit Site ↗</a>` : ''}
                  </div>
                </div>
              `;
              worksGrid.appendChild(row);
            });
            bindProjectDetailButtons();
          }
          document.dispatchEvent(new CustomEvent('portfolio:projects-loaded'));
        }
      } catch (projectError) {
        console.warn('Could not load projects:', projectError);
        if (worksGrid) {
          worksGrid.setAttribute('aria-busy', 'false');
          const errorState = document.createElement('div');
          errorState.className = 'col-span-full flex flex-col items-center gap-3 border border-zinc-200 bg-zinc-100/70 px-6 py-8 text-center';
          const message = document.createElement('p');
          message.className = 'text-sm text-zinc-600';
          message.textContent = 'Projects could not load right now.';
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'border border-zinc-300 bg-white px-4 py-2 font-mono-tech text-xs uppercase tracking-wider text-zinc-700 transition-colors hover:border-[#FF5500] hover:text-[#FF5500]';
          retry.textContent = 'Try again';
          retry.addEventListener('click', () => {
            renderProjectSkeletons(worksGrid);
            syncDynamicContent();
          }, { once: true });
          errorState.append(message, retry);
          worksGrid.replaceChildren(errorState);
          const counter = document.getElementById('projectsPageCounter');
          if (counter) counter.textContent = 'Projects unavailable';
        }
      }

      // 2. Skills
      const skillRes = await fetch('/api/skills');
      if (skillRes.ok) {
        const skillData = await skillRes.json();
        if (skillData.success && skillData.skills && skillData.skills.length > 0) {
          const skillsGrid = document.querySelector('.skills-grid');
          if (skillsGrid) {
            skillsGrid.innerHTML = '';
            skillData.skills.forEach((s, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              const item = document.createElement('div');
              item.className = 'skill-item group border-r border-b border-zinc-300/80 p-6 sm:p-7 flex flex-col justify-between gap-6 bg-white/40 hover:bg-white transition-colors';
              item.innerHTML = `
                <div class="flex items-center justify-between">
                  <span class="font-mono text-[10px] text-zinc-400">${num}</span>
                  <div class="w-6 h-6 text-zinc-900 group-hover:text-[#FF5500] transition-colors [&>svg]:w-full [&>svg]:h-full [&>svg]:fill-current">
                    ${s.icon_svg || '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>'}
                  </div>
                </div>
                <span class="font-display text-2xl uppercase tracking-wide text-zinc-900">${escapeHtml(s.name)}</span>
              `;
              skillsGrid.appendChild(item);
            });
          }
        }
      }

      // 3. Blogs
      const blogRes = await fetch('/api/blogs');
      if (blogRes.ok) {
        const blogData = await blogRes.json();
        if (blogData.success && blogData.blogs && blogData.blogs.length > 0) {
          const blogGrid = document.querySelector('.blog-grid');
          if (blogGrid) {
            blogGrid.innerHTML = '';
            blogData.blogs.forEach(b => {
              const key = 'blog_' + b.id;
              dynamicBlogsMap[key] = b;

              const article = document.createElement('article');
              article.className = 'blog-card group cursor-pointer p-6 sm:p-8 flex flex-col justify-between gap-6 bg-white/40 hover:bg-white transition-colors';
              article.setAttribute('data-blog', key);
              article.innerHTML = `
                <div>
                  <div class="flex items-center justify-between gap-4 mb-5 font-mono text-[11px] uppercase tracking-[0.1em] text-zinc-500">
                    <span class="text-[#FF5500]">${escapeHtml(b.category || 'Insights')}</span>
                    <button class="blog-card-share w-8 h-8 border border-zinc-300/80 inline-flex items-center justify-center hover:border-[#FF5500] hover:text-[#FF5500] transition-colors" title="Share article" aria-label="Share article">
                      <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92c0-1.61-1.31-2.92-2.92-2.92z"/></svg>
                    </button>
                  </div>
                  <div class="aspect-[16/9] w-full overflow-hidden border border-zinc-200 mb-5 bg-zinc-100">
                    <img src="${escapeHtml(b.image_url || 'assets/images/blog-1.jpg')}" alt="${escapeHtml(b.title)}" loading="lazy" decoding="async" fetchpriority="low" class="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-300" onerror="this.onerror=null;this.src='assets/images/blog-1.jpg'">
                  </div>
                  <h3 class="text-xl font-bold text-zinc-900 group-hover:text-[#FF5500] transition-colors leading-snug">${escapeHtml(b.title)}</h3>
                </div>
                <div class="pt-4 border-t border-zinc-200 flex items-center justify-between font-mono text-xs uppercase tracking-[0.1em] text-zinc-900">
                  <span>Read Case Study</span>
                  <span class="text-[#FF5500] group-hover:translate-x-1 transition-transform">→</span>
                </div>
              `;
              blogGrid.appendChild(article);
            });
            bindBlogCardClicks();
          }
        }
      }

      // 4. Profile
      const profRes = await fetch('/api/profile');
      if (profRes.ok) {
        const profData = await profRes.json();
        if (profData.success && profData.profile) {
          const prof = profData.profile;
          if (prof.title) {
            const title = document.getElementById('profileTitle');
            if (title) title.textContent = prof.title;
            document.title = `${prof.full_name || 'Dennis Shem O. Limo'} — ${prof.title}`;
          }
          if (prof.bio_short) {
            const summary = document.getElementById('profileSummary');
            if (summary) summary.textContent = prof.bio_short;
          }
        }
      }
    } catch (e) {
      console.warn('API sync fallback to static content:', e);
    }
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Trigger sync on load
  syncDynamicContent();

  // ==========================================================================
  // 9. GET IN TOUCH (BACKEND API INTEGRATION)
  // ==========================================================================
  const quoteForm = document.getElementById('quoteForm');
  const sendBtn = document.getElementById('sendBtn');

  if (quoteForm && sendBtn) {
    quoteForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const phone = document.getElementById('contactPhone').value.trim();
      const message = document.getElementById('contactMessage').value.trim();

      if (!name || !email || !message) {
        showToast('Please enter your name, email, and message.', '⚠️');
        return;
      }

      if (!email.includes('@') || !email.includes('.')) {
        showToast('Please provide a valid email address.', '⚠️');
        return;
      }

      const originalText = sendBtn.innerHTML;
      sendBtn.disabled = true;
      sendBtn.innerHTML = `<span class="spinner"></span> <span>Saving to database...</span>`;

      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name, email, phone, message })
        });

        const result = await response.json();

        if (response.ok && result.success) {
          quoteForm.reset();
          showToast(result.message || `Thank you ${name}! Dennis has received your message.`, '✉️');
        } else {
          showToast(result.error || 'Failed to send message. Please try again.', '⚠️');
        }
      } catch (err) {
        console.error('Contact form submission error:', err);
        showToast('Connection issue. Please retry or email directly at shemdennis5@gmail.com', '⚠️');
      } finally {
        sendBtn.disabled = false;
        sendBtn.innerHTML = originalText;
      }
    });
  }

  // ==========================================================================
  // 10. COMPACT PROJECT STAGE (PAGINATED ANIMATE-IN + CATEGORY FILTER + EMAIL)
  // ==========================================================================
  const filterButtons = document.querySelectorAll('.filter-btn');
  const projectsGrid = document.getElementById('projects-grid');
  let projectCards = Array.from(document.querySelectorAll('#projects-grid .project-card'));
  const prevBtn = document.getElementById('projectsPrevBtn');
  const nextBtn = document.getElementById('projectsNextBtn');
  const pageCounter = document.getElementById('projectsPageCounter');
  const dotsContainer = document.getElementById('projectsDots');

  let activeFilter = 'all';
  let currentPage = 0;

  function getPerPage() {
    if (window.innerWidth >= 1600) return 4;
    if (window.innerWidth >= 1100) return 3;
    return 2;
  }

  function renderProjectStage(animate = true) {
    if (!projectCards.length) {
      if (pageCounter) pageCounter.textContent = '00 / 00';
      if (prevBtn) prevBtn.disabled = true;
      if (nextBtn) nextBtn.disabled = true;
      if (dotsContainer) dotsContainer.replaceChildren();
      return;
    }
    const perPage = getPerPage();
    const matching = projectCards.filter(
      (card) => activeFilter === 'all' || card.getAttribute('data-category') === activeFilter
    );
    const totalPages = Math.max(1, Math.ceil(matching.length / perPage));
    if (currentPage >= totalPages) currentPage = totalPages - 1;
    if (currentPage < 0) currentPage = 0;

    const start = currentPage * perPage;
    const end = start + perPage;

    projectCards.forEach((card) => {
      card.style.display = 'none';
      card.classList.remove('project-card-enter');
      card.style.animationDelay = '';
    });

    const visibleSlice = matching.slice(start, end);
    visibleSlice.forEach((card, idx) => {
      card.style.display = 'flex';
      card.classList.add('is-visible');
      if (animate) {
        void card.offsetWidth;
        card.style.animationDelay = `${idx * 80}ms`;
        card.classList.add('project-card-enter');
      }
    });

    if (pageCounter) {
      const firstNum = String(start + 1).padStart(2, '0');
      const lastNum = String(Math.min(end, matching.length)).padStart(2, '0');
      const totalNum = String(matching.length).padStart(2, '0');
      pageCounter.textContent = matching.length > 0
        ? `${firstNum}${firstNum !== lastNum ? ` — ${lastNum}` : ''} / ${totalNum}`
        : '00 / 00';
    }

    if (prevBtn) prevBtn.disabled = currentPage === 0;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages - 1;

    if (dotsContainer) {
      dotsContainer.innerHTML = '';
      for (let i = 0; i < totalPages; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Project page ${i + 1}`);
        dot.className = i === currentPage
          ? 'w-6 h-1.5 bg-[#FF5500] transition-all'
          : 'w-2.5 h-1.5 bg-zinc-300 hover:bg-zinc-500 transition-all';
        dot.addEventListener('click', () => {
          currentPage = i;
          renderProjectStage(true);
        });
        dotsContainer.appendChild(dot);
      }
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.getAttribute('data-filter') || 'all';
      currentPage = 0;

      filterButtons.forEach((b) => {
        b.classList.remove('active', 'bg-zinc-900', 'text-white', 'border-zinc-900');
        b.classList.add('border-zinc-300', 'text-zinc-700');
      });
      btn.classList.add('active', 'bg-zinc-900', 'text-white', 'border-zinc-900');
      btn.classList.remove('border-zinc-300', 'text-zinc-700');

      renderProjectStage(true);
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (currentPage > 0) {
        currentPage--;
        renderProjectStage(true);
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const perPage = getPerPage();
      const matchingCount = projectCards.filter(
        (card) => activeFilter === 'all' || card.getAttribute('data-category') === activeFilter
      ).length;
      if (currentPage < Math.ceil(matchingCount / perPage) - 1) {
        currentPage++;
        renderProjectStage(true);
      }
    });
  }

  // Touch swipe support on the project stage
  if (projectsGrid) {
    let touchStartX = 0;
    projectsGrid.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].clientX;
    }, { passive: true });
    projectsGrid.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 48) {
        if (dx < 0 && nextBtn && !nextBtn.disabled) nextBtn.click();
        if (dx > 0 && prevBtn && !prevBtn.disabled) prevBtn.click();
      }
    }, { passive: true });
  }

  window.addEventListener('resize', () => renderProjectStage(false));
  document.addEventListener('portfolio:projects-loaded', () => {
    projectCards = Array.from(document.querySelectorAll('#projects-grid .project-card'));
    currentPage = 0;
    const allFilter = document.querySelector('.filter-btn[data-filter="all"]');
    if (allFilter) allFilter.textContent = `All (${String(projectCards.length).padStart(2, '0')})`;
    renderProjectStage(false);
  });
  renderProjectStage(false);

  const copyEmailBtn = document.getElementById('copy-email-btn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', async () => {
      const email = copyEmailBtn.getAttribute('data-email');
      try {
        await navigator.clipboard.writeText(email);
        const original = copyEmailBtn.textContent;
        copyEmailBtn.textContent = 'Copied ✓';
        copyEmailBtn.classList.add('border-[#FF5500]', 'text-[#FF5500]');
        showToast(`Copied ${email} to clipboard`, '📋');
        setTimeout(() => {
          copyEmailBtn.textContent = original;
          copyEmailBtn.classList.remove('border-[#FF5500]', 'text-[#FF5500]');
        }, 2000);
      } catch (err) {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  // ==========================================================================
  // 11. VISITOR & PROJECT ANALYTICS LOGGING
  // ==========================================================================
  function logEvent(eventType, targetName = '') {
    try {
      fetch('/api/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_type: eventType, target_name: targetName })
      }).catch(() => {});
    } catch (e) {}
  }

  // Log page view
  logEvent('page_view', window.location.pathname);

  // Track project clicks
  document.querySelectorAll('a[href*="onrender.com"], a[href*="pythonanywhere.com"]').forEach((link) => {
    link.addEventListener('click', () => {
      logEvent('project_click', link.getAttribute('href'));
    });
  });

  // ==========================================================================
  // 12. HERO TYPEWRITER, SCROLL REVEAL & SCROLL PROGRESS
  // ==========================================================================
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // A. Typewriter Effect in Hero Bio
  const typewriterEl = document.getElementById('heroTypewriter');
  if (typewriterEl && !prefersReducedMotion) {
    const phrases = [
      'high-craft interfaces,',
      'data science solutions,',
      'ML & OCR pipelines,',
      'scalable intelligent products,'
    ];
    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let isDeleting = true;

    const tickTypewriter = () => {
      const current = phrases[phraseIdx];
      if (isDeleting) {
        charIdx--;
        typewriterEl.textContent = current.slice(0, charIdx);
        if (charIdx === 0) {
          isDeleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          setTimeout(tickTypewriter, 320);
        } else {
          setTimeout(tickTypewriter, 32);
        }
      } else {
        charIdx++;
        typewriterEl.textContent = current.slice(0, charIdx);
        if (charIdx === current.length) {
          isDeleting = true;
          setTimeout(tickTypewriter, 2000);
        } else {
          setTimeout(tickTypewriter, 58);
        }
      }
    };

    setTimeout(tickTypewriter, 2200);
  }

  // B. Scroll-Triggered Editorial Reveals
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length > 0) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

      revealEls.forEach((el, idx) => {
        if (el.classList.contains('project-card')) {
          el.style.transitionDelay = `${(idx % 2) * 80}ms`;
        }
        revealObserver.observe(el);
      });
    }
  }

  // C. Top Scroll Progress Hairline
  const scrollProgress = document.getElementById('scrollProgress');
  if (scrollProgress) {
    const updateScrollProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
      scrollProgress.style.width = `${pct.toFixed(2)}%`;
    };
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    updateScrollProgress();
  }

  // D. Footer "LET'S BUILD." Scroll-Triggered Typewriter
  const footerHeading = document.getElementById('footerMegaHeading');
  const footerTypeEl = document.getElementById('footerTypewriter');
  const footerDotEl = document.getElementById('footerDot');
  if (footerHeading && footerTypeEl && footerDotEl) {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      footerDotEl.classList.add('footer-dot-pulse');
    } else {
      const targetText = 'LET’S BUILD';
      footerTypeEl.textContent = '';
      footerDotEl.style.opacity = '0';

      const footerObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          obs.unobserve(entry.target);

          let i = 0;
          const typeFooter = () => {
            i++;
            footerTypeEl.textContent = targetText.slice(0, i);
            if (i < targetText.length) {
              setTimeout(typeFooter, 65);
            } else {
              footerDotEl.style.opacity = '1';
              footerDotEl.classList.add('footer-dot-pulse');
            }
          };
          setTimeout(typeFooter, 150);
        });
      }, { threshold: 0.25 });

      footerObserver.observe(footerHeading);
    }
  }

});
