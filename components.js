// Function to load HTML components globally
async function loadComponent(elementId, filePath) {
    try {
        const response = await fetch(filePath);
        if (!response.ok) throw new Error(`Failed to load ${filePath}`);
        const html = await response.text();
        document.getElementById(elementId).innerHTML = html;
    } catch (error) {
        console.error('Error loading component:', error);
    }
}

function setActiveNavLinks() {
    let currentPath = window.location.pathname.split('/').pop() || 'index.html';
    if (currentPath === '') currentPath = 'index.html';

    const navLinks = document.querySelectorAll('#header-placeholder a');
    
    navLinks.forEach(link => {
        const linkHref = link.getAttribute('href');
        if (linkHref && linkHref === currentPath) {
            // For desktop links
            if (link.classList.contains('text-brand-600')) {
                link.classList.remove('text-brand-600');
                link.classList.add('text-accent', 'border-b-2', 'border-accent', 'pb-1');
            }
            // For mobile links
            else if (link.classList.contains('text-brand-900') && !link.classList.contains('bg-accent')) {
                link.classList.remove('text-brand-900', 'border-brand-50');
                link.classList.add('text-accent', 'border-accent', 'border-b-2');
            }
        }
    });
}

// Load global components when DOM is ready
document.addEventListener("DOMContentLoaded", async () => {
    if (document.getElementById('header-placeholder')) {
        await loadComponent('header-placeholder', 'header.html');
        setActiveNavLinks();
    }
    if (document.getElementById('footer-placeholder')) {
        await loadComponent('footer-placeholder', 'footer.html');
        
        // Set current year in footer after it loads
        const yearSpan = document.getElementById('current-year');
        if (yearSpan) {
            yearSpan.textContent = new Date().getFullYear();
        }
    }
});
