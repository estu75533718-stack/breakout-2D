// ==========================================================
// 1. VARIABLES Y CONFIGURACIÓN BÁSICA
// ==========================================================
const canvas = document.getElementById("miCanvas"); // Obtiene el elemento canvas del HTML por su ID
const ctx = canvas.getContext("2d"); // Obtiene el contexto 2D para poder dibujar formas en el lienzo

let score = 0, lives = 3, level = 1, isPaused = false, baseSpeed = 2.5; // Variables globales: puntos, vidas, nivel, estado de pausa y velocidad
let paddleW = 75, paddleH = 10, paddleX = (canvas.width - 75) / 2, paddleTimer; // Configura ancho, alto, posición de la pala y un temporizador
let rightBtn = false, leftBtn = false; // Variables booleanas para saber si las flechas del teclado están pulsadas

// Variables de los bloques
let brickRows = 3, brickCols = 5, bW = 75, bH = 20, bPad = 10, bTop = 40, bLeft = 30; // Define cantidad, tamaño y márgenes de los ladrillos
let bricks = [], bricksDestroyed = 0; // Matriz vacía para guardar los ladrillos y contador de destruidos
const colors = ["#FF3366", "#FF9933", "#33CC33", "#3399FF", "#CC33FF", "#FFFF33", "#00FFFF"]; // Arreglo de colores para cada fila de bloques

// Objetos y entidades
let poder = { listo: true, activo: false, x: 0, y: 0, rad: 0, max: 120 }; // Objeto que controla la onda expansiva del clic
let drops = [], balls = [], ballRadius = 8; // Arreglos para poderes que caen, pelotas activas y radio de las mismas

// =================================== =======================
// 2. INICIALIZAR EL JUEGO (Crear bloques y pelotas)
// ==========================================================
const initBalls = () => { // Declara una función para crear las pelotas al inicio
    balls = []; // Vacía cualquier pelota anterior del arreglo
    let cant = 2 + Math.floor(level / 5); // Calcula el número de pelotas (empieza en 2, sube 1 cada 5 niveles)
    for(let i = 0; i < cant; i++) // Bucle para crear la cantidad de pelotas necesarias
        balls.push({ x: canvas.width/2 + (i*15 - (cant-1)*7.5), y: canvas.height-30, dx: (i%2===0?1:-1)*baseSpeed, dy: -baseSpeed, st: 1 }); // Añade cada pelota al centro, alternando direcciones (st=1 es "viva")
}; // Cierra la función initBalls

const initBricks = () => { // Declara una función para generar los bloques del nivel
    bricksDestroyed = 0; drops = []; // Reinicia el contador de bloques rotos y elimina poderes en pantalla
    for(let c = 0; c < brickCols; c++) { // Bucle que recorre las columnas
        bricks[c] = []; // Crea un sub-arreglo para la columna actual
        for(let r = 0; r < brickRows; r++) bricks[c][r] = { x: 0, y: 0, st: 1 }; // Llena las filas con objetos bloque (st:1 significa intacto)
    } // Cierra el bucle de columnas
}; // Cierra la función initBricks
initBalls(); initBricks(); // Ejecuta ambas funciones para preparar el primer nivel

// ==========================================================
// 3. CONTROLES (Teclado, ratón y clics)
// ==========================================================
document.onkeydown = e => { if(e.key==="ArrowRight") rightBtn=true; else if(e.key==="ArrowLeft") leftBtn=true; else if(e.key.toLowerCase()==="p") isPaused=!isPaused; }; // Al presionar tecla: mueve pala o pausa si es "P"
document.onkeyup = e => { if(e.key==="ArrowRight") rightBtn=false; else if(e.key==="ArrowLeft") leftBtn=false; }; // Al soltar tecla: detiene el movimiento de la pala
document.onmousemove = e => { if(!isPaused) paddleX = Math.min(Math.max(e.clientX - canvas.offsetLeft - paddleW/2, 0), canvas.width - paddleW); }; // Al mover el ratón: mueve la pala respetando los bordes

// Clic para detonar explosión
document.onmousedown = e => { // Detecta cuando se hace clic con el ratón
    let bAct = balls.find(b => b.st === 1) || balls[0]; // Busca una pelota activa de la cual saldrá la explosión
    if(e.button === 0 && poder.listo && !isPaused && bAct) { // Si es clic izquierdo, el poder está listo y el juego corre:
        poder = { ...poder, listo: false, activo: true, x: bAct.x, y: bAct.y, rad: 10 }; // Inicia el poder actualizando su radio y posición
        bricks.forEach(col => col.forEach(b => { // Recorre todos los bloques buscando cuáles romper
            if(b.st === 1 && Math.hypot(poder.x - (b.x+bW/2), poder.y - (b.y+bH/2)) <= poder.max) romperBloque(b); // Si la distancia entre el bloque y la explosión es menor al radio, lo rompe
        })); // Cierra el recorrido de bloques
        checkWin(); setTimeout(() => poder.listo = true, 5000); // Revisa si se ganó el nivel y recarga el poder tras 5 segundos
    } // Cierra el condicional de disparo de poder
}; // Cierra el evento de clic

// ==========================================================
// 4. LÓGICA DE PODERES Y NIVELES
// ==========================================================
const nextLevel = () => { level++; baseSpeed+=0.5; if(brickRows<7) brickRows++; poder.listo=true; paddleW=75; initBricks(); initBalls(); }; // Sube nivel, velocidad, filas (máx 7), y resetea variables
const checkWin = () => { if(bricksDestroyed >= brickRows*brickCols) { alert(`¡Nivel ${level} completado!`); nextLevel(); } }; // Compara rotos vs totales. Si rompió todos, avisa y pasa de nivel

const romperBloque = b => { // Función que se activa cada vez que un bloque debe ser destruido
    b.st = 0; score += 10; bricksDestroyed++; // Cambia el estado a 0 (roto), suma puntos e incrementa el contador
    if(Math.random() < 0.20) { // Hay un 20% de probabilidad (0.20) de que suelte una recompensa
        let t = [{id:'e',c:'#0FF',l:'E'}, {id:'s',c:'#F00',l:'S'}, {id:'l',c:'#0F0',l:'V'}, {id:'m',c:'#FF0',l:'M'}, {id:'p',c:'#F0F',l:'P'}][Math.floor(Math.random()*5)]; // Elige un tipo de poder al azar del arreglo
        drops.push({ x: b.x + bW/2 - 8, y: b.y, act: true, ...t }); // Añade el poder a la lista 'drops' para que empiece a caer
    } // Cierra el condicional de probabilidad
}; // Cierra la función romperBloque

const aplicarPoder = id => { // Función que se ejecuta si la pala atrapa un poder
    if(id === 'e') { paddleW = 130; clearTimeout(paddleTimer); paddleTimer = setTimeout(() => paddleW = 75, 10000); } // Tipo 'e': Expande la pala a 130px durante 10 segundos
    else if(id === 's') { paddleW = 40; clearTimeout(paddleTimer); paddleTimer = setTimeout(() => paddleW = 75, 10000); } // Tipo 's': Encoge la pala a 40px durante 10 segundos
    else if(id === 'l') lives++; // Tipo 'l': Suma 1 vida extra
    else if(id === 'm') balls.push({x: paddleX+paddleW/2, y: canvas.height-30, dx: baseSpeed, dy: -baseSpeed, st: 1}, {x: paddleX+paddleW/2, y: canvas.height-30, dx: -baseSpeed, dy: -baseSpeed, st: 1}); // Tipo 'm': Dispara 2 pelotas nuevas desde la pala
    else if(id === 'p') poder.listo = true; // Tipo 'p': Recarga instantáneamente el poder de explosión
}; // Cierra la función aplicarPoder

// ==========================================================
// 5. MOTOR GRÁFICO (Se repite 60 veces por segundo)
// ==========================================================
const draw = () => { // Define el bucle principal del juego que dibuja cada frame
    ctx.clearRect(0, 0, canvas.width, canvas.height); // Borra todo lo dibujado en el fotograma anterior
    
    // 5.1 Dibujar Interfaz (Textos)
    ctx.font = "bold 16px Arial"; ctx.fillStyle = "#ff0000"; ctx.fillText(`Score: ${score}   Lives: ${lives}`, 8, 20); // Dibuja la puntuación y las vidas en la esquina superior izquierda
    ctx.fillStyle = "#0066ff"; ctx.fillText(`Nivel: ${level}`, canvas.width/2+30, 20); // Dibuja el nivel actual en el medio a la derecha
    ctx.fillStyle = poder.listo ? "#ff8800" : "#888"; ctx.fillText(poder.listo ? "Poder (Click)" : "Recargando...", canvas.width/2-110, 20); // Indica el estado del poder (Naranja si listo, gris si cargando)

    // 5.2 Dibujar Bloques
    bricks.forEach((col, c) => col.forEach((b, r) => { // Recorre todos los bloques almacenados
        if(b.st === 1) { // Verifica si el bloque sigue activo (no destruido)
            b.x = c*(bW+bPad)+bLeft; b.y = r*(bH+bPad)+bTop; // Calcula su posición (X e Y) basándose en su índice y márgenes
            ctx.fillStyle = colors[r%colors.length]; ctx.fillRect(b.x, b.y, bW, bH); // Le aplica el color correspondiente a su fila y lo dibuja
        } // Cierra condicional de bloque activo
    })); // Cierra el bucle de bloques

    // 5.3 Dibujar Pala
    ctx.fillStyle = "#ff0000"; ctx.fillRect(paddleX, canvas.height-paddleH, paddleW, paddleH); // Dibuja la pala de color rojo usando su variable X dinámica

    // 5.4 Dibujar y mover Poderes Cayendo
    drops.forEach(d => { // Recorre la lista de poderes en pantalla
        if(!d.act) return; // Si el poder ya fue atrapado, lo ignora y pasa al siguiente
        ctx.fillStyle = d.c; ctx.fillRect(d.x, d.y, 18, 18); // Dibuja el cuadradito del color de ese poder específico
        ctx.fillStyle = "#000"; ctx.font = "bold 14px Arial"; ctx.fillText(d.l, d.x+4, d.y+14); // Le pinta la letra correspondiente en el centro
        if(!isPaused) d.y += 2.5; // Si no hay pausa, le suma 2.5 a su Y para que caiga
        if(d.y+18 > canvas.height-paddleH && d.x+18 > paddleX && d.x < paddleX+paddleW) { d.act = false; score+=15; aplicarPoder(d.id); } // Si choca con la pala: lo desactiva, da 15 pts y aplica el efecto
    }); // Cierra el bucle de poderes

    // 5.5 Animación de Explosión (Onda naranja)
    if(poder.activo) { // Revisa si una onda expansiva está en progreso
        ctx.beginPath(); ctx.arc(poder.x, poder.y, poder.rad, 0, Math.PI*2); // Prepara un círculo en el origen de la explosión
        ctx.fillStyle = "rgba(255, 136, 0, 0.4)"; ctx.fill(); ctx.closePath(); // Lo pinta de naranja semitransparente
        if(!isPaused) poder.rad += 8; // Aumenta el radio del círculo en 8px por frame para que se expanda
        if(poder.rad >= poder.max) poder.activo = false; // Detiene la explosión cuando alcanza el tamaño máximo
    } // Cierra bloque de explosión

    if(isPaused) { ctx.font="bold 30px Arial"; ctx.fillStyle="#000"; ctx.fillText("PAUSADO", canvas.width/2-70, canvas.height/2); return requestAnimationFrame(draw); } // Si está pausado, muestra el texto y vuelve a llamar a 'draw' deteniendo la lógica de abajo

    // 5.6 Física de las Pelotas
    let vivas = 0; // Inicia un contador local de pelotas en pantalla
    balls.forEach(ball => { // Recorre cada pelota del arreglo
        if(ball.st === 0) return; // Si esa pelota "murió" cayendo al vacío, la ignora
        vivas++; // Como está viva, suma 1 al contador
        ctx.beginPath(); ctx.arc(ball.x, ball.y, ballRadius, 0, Math.PI*2); // Prepara el trazado de la pelota redonda
        ctx.fillStyle = poder.listo ? "#ff8800" : "#00ff62"; ctx.fill(); ctx.closePath(); // La pinta naranja si el poder del clic está listo, o verde si no

        // Rebotes en paredes y techo
        if(ball.x+ball.dx > canvas.width-ballRadius || ball.x+ball.dx < ballRadius) ball.dx = -ball.dx; // Si toca pared derecha o izquierda, invierte dirección horizontal
        if(ball.y+ball.dy < ballRadius) ball.dy = -ball.dy; // Si toca el techo, invierte dirección vertical
        else if(ball.y+ball.dy > canvas.height-ballRadius) { // Si toca el borde inferior del lienzo...
            // Rebote en pala (ángulo dinámico) o caída al vacío
            if(ball.x > paddleX && ball.x < paddleX+paddleW) { // ...revisa si coincide con la posición de la pala
                ball.dy = -ball.dy; // Invierte el movimiento vertical para rebotar
                ball.dx = ((ball.x - (paddleX + paddleW/2)) / (paddleW/2)) * (baseSpeed*1.5); // Calcula el ángulo horizontal dependiendo de qué parte de la pala golpeó
                ball.y = canvas.height - ballRadius - paddleH; // Sube la pelota a la superficie de la pala para evitar un bug de atasco
            } else ball.st = 0; // Si no tocó la pala, la pelota muere (cambia estado a 0)
        } // Cierra lógicas de borde inferior

        // Rebote en bloques
        bricks.forEach(col => col.forEach(b => { // Comprueba colisiones iterando sobre cada bloque
            if(b.st===1 && ball.x>b.x && ball.x<b.x+bW && ball.y>b.y && ball.y<b.y+bH) { ball.dy = -ball.dy; romperBloque(b); checkWin(); } // Si toca un bloque activo, rebota, llama a romperlo y verifica si se ganó el nivel
        })); // Cierra comprobación de bloques
        
        ball.x += ball.dx; ball.y += ball.dy; // Actualiza las coordenadas X e Y de la pelota sumándole su velocidad
    }); // Cierra el bucle de pelotas

    // 5.7 Revisión de vidas y reinicio de ciclo
    if(vivas === 0) { // Si el contador de pelotas vivas se quedó en 0 (se cayeron todas)
        if(--lives === 0) { alert(`Game Over! Score: ${score}`); document.location.reload(); } // Resta 1 vida. Si llega a 0, alerta Game Over y recarga la pestaña
        else { initBalls(); drops=[]; paddleW=75; clearTimeout(paddleTimer); paddleX=(canvas.width-paddleW)/2; } // Si hay vidas, reinicia las pelotas, limpia poderes y centra la pala de nuevo
    } // Cierra revisión de vidas

    if(rightBtn && paddleX < canvas.width-paddleW) paddleX += 7; else if(leftBtn && paddleX > 0) paddleX -= 7; // Mueve la pala a la izquierda o derecha en 7px por frame si la flecha está presionada
    requestAnimationFrame(draw); // Le pide al navegador que ejecute 'draw' de nuevo en el próximo frame (creando la animación)
}; // Cierra la función principal draw
draw(); // Llama a 'draw' por primera vez para dar arranque al juego