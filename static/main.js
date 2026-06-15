let map;
let markers = {};
let pointsData = [];

function initMap() {
    map = L.map('map').setView([40.7128, -74.0060], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
}

function getOccupancyColor(occupancy) {
    if (occupancy < 33) return 'green';
    if (occupancy < 66) return 'orange';
    return 'red';
}

function loadPoints() {
    fetch('/api/points')
        .then(response => response.json())
        .then(data => {
            pointsData = data;
            updateDisplay();
        });
}

function updateDisplay() {
    // Clear existing markers
    Object.values(markers).forEach(m => map.removeLayer(m));
    markers = {};

    // Filter based on search and category
    const searchText = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;

    const filtered = pointsData.filter(p => {
        const nameMatch = p.name.toLowerCase().includes(searchText);
        const catMatch = category === 'all' || p.category === category;
        return nameMatch && catMatch;
    });

    // Add markers
    filtered.forEach(p => {
        const color = getOccupancyColor(p.occupancy);
        const marker = L.circleMarker([p.lat, p.lng], {
            radius: 10,
            color: color,
            fillColor: color,
            fillOpacity: 0.7
        }).addTo(map);
        marker.bindPopup(`<b>${p.name}</b><br>${p.category}<br>Occupancy: ${p.occupancy}%`);
        marker.on('click', () => highlightInList(p.id));
        markers[p.id] = marker;
    });

    // Update list
    const listDiv = document.getElementById('pointsList');
    listDiv.innerHTML = '';
    filtered.forEach(p => {
        const item = document.createElement('div');
        item.className = 'list-item';
        item.dataset.id = p.id;
        item.innerHTML = `<strong>${p.name}</strong> - ${p.category} (${p.occupancy}%)`;
        item.addEventListener('click', () => {
            if (markers[p.id]) {
                map.flyTo([p.lat, p.lng], 17);
                markers[p.id].openPopup();
                highlightInList(p.id);
            }
        });
        listDiv.appendChild(item);
    });
}

function highlightInList(id) {
    document.querySelectorAll('.list-item').forEach(el => {
        el.classList.remove('active');
        if (el.dataset.id == id) {
            el.classList.add('active');
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    initMap();
    loadPoints();

    document.getElementById('searchInput').addEventListener('input', updateDisplay);
    document.getElementById('categoryFilter').addEventListener('change', updateDisplay);

    document.getElementById('addForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('newName').value.trim();
        const lat = parseFloat(document.getElementById('newLat').value);
        const lng = parseFloat(document.getElementById('newLng').value);
        const category = document.getElementById('newCategory').value;
        const occupancy = parseInt(document.getElementById('newOccupancy').value);

        if (!name || isNaN(lat) || isNaN(lng)) {
            alert('Please fill in name, lat, lng');
            return;
        }

        fetch('/api/points', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, lat, lng, category, occupancy })
        })
        .then(response => {
            if (response.ok) {
                document.getElementById('addForm').reset();
                loadPoints();
            } else {
                alert('Error adding point');
            }
        });
    });
});