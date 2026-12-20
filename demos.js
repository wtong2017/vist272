(() => {
    if (typeof window.p5 !== "function") return;

    const makeDemo = (id, sketch, label) => {
        const host = document.getElementById(id);
        if (!host) return;
        const start = () => {
            new window.p5((p) => {
                sketch(p);
                p.setup = ((setup) => () => {
                    setup();
                    if (p.canvas) {
                        p.canvas.setAttribute("aria-label", label);
                        p.canvas.setAttribute("role", "img");
                        p.canvas.setAttribute("tabindex", "0");
                    }
                })(p.setup);
            }, host);
        };
        if ("IntersectionObserver" in window) {
            const observer = new IntersectionObserver((entries) => {
                if (!entries.some((entry) => entry.isIntersecting)) return;
                observer.disconnect();
                start();
            }, { rootMargin: "180px" });
            observer.observe(host);
        } else {
            start();
        }
    };

    makeDemo("demo-implicit", (p) => {
        const resolution = 300;
        const sourceSize = 600;
        const circles = [
            [100, 100, 50], [150, 150, 100], [350, 250, 150],
            [450, 400, 200], [150, 450, 75], [250, 350, 150]
        ];
        const maxThreshold = Math.exp(2);
        let field;
        let fieldImage;
        let step = 0;

        const replay = () => {
            step = 0;
            p.loop();
        };

        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(resolution, resolution);
            p.frameRate(6);
            field = new Float32Array(resolution * resolution);
            for (let y = 0; y < resolution; y += 1) {
                for (let x = 0; x < resolution; x += 1) {
                    let value = 0;
                    for (const [cx, cy, radius] of circles) {
                        const dx = x * sourceSize / resolution - cx;
                        const dy = sourceSize - 1 - y * sourceSize / resolution - cy;
                        value += Math.exp(2 * (1 - Math.hypot(dx, dy) / radius));
                    }
                    field[y * resolution + x] = value;
                }
            }
            fieldImage = p.createImage(resolution, resolution);
            fieldImage.loadPixels();
        };

        p.draw = () => {
            const threshold = maxThreshold * (1 - step / 20);
            for (let i = 0; i < field.length; i += 1) {
                const offset = i * 4;
                if (field[i] < threshold) {
                    fieldImage.pixels[offset] = 0;
                    fieldImage.pixels[offset + 1] = 0;
                    fieldImage.pixels[offset + 2] = 0;
                } else {
                    const blend = p.constrain((field[i] - threshold) / maxThreshold, 0, 1);
                    fieldImage.pixels[offset] = 255 * blend;
                    fieldImage.pixels[offset + 1] = 127.5;
                    fieldImage.pixels[offset + 2] = 255 * (1 - blend);
                }
                fieldImage.pixels[offset + 3] = 255;
            }
            fieldImage.updatePixels();
            p.image(fieldImage, 0, 0);
            if (step < 18) {
                step += 1;
            } else {
                p.noLoop();
            }
        };

        p.mousePressed = () => {
            if (p.mouseX >= 0 && p.mouseX <= p.width && p.mouseY >= 0 && p.mouseY <= p.height) replay();
        };
        p.keyPressed = () => {
            if (document.activeElement === p.canvas && (p.key === " " || p.key === "Enter")) replay();
        };
    }, "Blue and orange implicit shapes merge as the threshold falls. Click or press Enter to replay.");

    makeDemo("demo-masks", (p) => {
        let room;
        let pipe;
        let bubbleImage;
        let bubble = null;

        const removeGreen = (image, alpha = 255) => {
            image.loadPixels();
            for (let i = 0; i < image.pixels.length; i += 4) {
                const r = image.pixels[i];
                const g = image.pixels[i + 1];
                const b = image.pixels[i + 2];
                image.pixels[i + 3] = g > 204 && r < 51 && b < 51 ? 0 : alpha;
            }
            image.updatePixels();
            return image;
        };

        p.preload = () => {
            room = p.loadImage("assets/demos/living-room.png");
            pipe = p.loadImage("assets/demos/pipe.png");
            bubbleImage = p.loadImage("assets/demos/bubble.png");
        };

        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(960, 540);
            pipe = removeGreen(pipe);
            bubbleImage = removeGreen(bubbleImage, 153);
            p.noLoop();
        };

        p.draw = () => {
            p.image(room, 0, 0);
            p.image(pipe, 165, 75);
            p.noStroke();
            p.fill(255, 255, 255, 51);
            p.rect(590, 220, 168, 105);
            if (bubble !== null) {
                const startY = 75 + 138 - bubbleImage.width;
                p.image(bubbleImage, 675 - bubbleImage.width / 2, startY - bubble);
                if (bubble < startY + bubbleImage.width) {
                    bubble += 1;
                } else {
                    bubble = null;
                    p.noLoop();
                }
            }
        };

        const releaseBubble = () => {
            if (bubble === null) {
                bubble = 0;
                p.loop();
            }
        };
        p.mouseClicked = () => {
            if (p.mouseX > 590 && p.mouseX < 758 && p.mouseY > 220 && p.mouseY < 325) releaseBubble();
        };
        p.keyPressed = () => {
            if (document.activeElement === p.canvas && (p.key === " " || p.key === "Enter")) releaseBubble();
        };
    }, "A pipe composited into a living room with a clickable bowl that releases translucent bubbles.");

    makeDemo("demo-convolution", (p) => {
        let original;
        let blurred;
        let sharpened;

        p.preload = () => {
            original = p.loadImage("assets/demos/small-toys.png");
        };

        const convolve = (source, kernel, divisor) => {
            source.loadPixels();
            const result = p.createImage(source.width, source.height);
            result.loadPixels();
            const side = Math.sqrt(kernel.length);
            const radius = Math.floor(side / 2);
            for (let y = 0; y < source.height; y += 1) {
                for (let x = 0; x < source.width; x += 1) {
                    let red = 0;
                    let green = 0;
                    let blue = 0;
                    for (let ky = 0; ky < side; ky += 1) {
                        for (let kx = 0; kx < side; kx += 1) {
                            const sx = x + kx - radius;
                            const sy = y + radius - ky;
                            if (sx < 0 || sx >= source.width || sy < 0 || sy >= source.height) continue;
                            const sourceIndex = (sy * source.width + sx) * 4;
                            const weight = kernel[ky * side + kx];
                            red += source.pixels[sourceIndex] * weight;
                            green += source.pixels[sourceIndex + 1] * weight;
                            blue += source.pixels[sourceIndex + 2] * weight;
                        }
                    }
                    const index = (y * source.width + x) * 4;
                    result.pixels[index] = p.constrain(red / divisor, 0, 255);
                    result.pixels[index + 1] = p.constrain(green / divisor, 0, 255);
                    result.pixels[index + 2] = p.constrain(blue / divisor, 0, 255);
                    result.pixels[index + 3] = 255;
                }
            }
            result.updatePixels();
            return result;
        };

        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(900, 600);
            p.frameRate(2);
            const weights = [1, 6, 15, 20, 15, 6, 1];
            blurred = convolve(original, weights.flatMap((y) => weights.map((x) => x * y)), 4096);
            sharpened = convolve(original, [0, -1, 0, -1, 5, -1, 0, -1, 0], 1);
            p.background(255);
        };

        let iteration = 0;
        p.draw = () => {
            const x = (p.width - 2 * original.width) / 3;
            const y = (p.height - 2 * original.height) / 3;
            if (iteration === 0) p.image(original, x, y);
            else if (iteration === 1) p.image(blurred, original.width + 2 * x, y);
            else if (iteration === 2) p.image(sharpened, x, original.height + 2 * y);
            else p.noLoop();
            iteration += 1;
        };
    }, "Original toy image beside its low-pass blurred and high-pass sharpened versions.");

    makeDemo("demo-orbits", (p) => {
        const stars = [];
        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(900, 700);
            p.colorMode(p.RGB, 1);
        };

        const makeStar = (x, y) => {
            const radius = p.random(8, 50);
            const planets = Array.from({ length: Math.floor(p.random(1, 9)) }, () => {
                const orbit = p.random(radius * 2, radius * 6);
                return {
                    orbit,
                    angle: p.random(360),
                    speed: 0.5 * (radius * 4) / (orbit - radius * 2 + orbit / 5),
                    color: p.color(p.random(0.3, 1), p.random(0.3, 1), p.random(0.3, 1))
                };
            });
            stars.push({ x, y, radius, planets });
        };

        p.draw = () => {
            p.background(0);
            p.noStroke();
            for (const star of stars) {
                p.fill(1, 1, 0.1);
                p.circle(star.x, star.y, star.radius);
                for (const planet of star.planets) {
                    const angle = p.radians(planet.angle);
                    p.fill(planet.color);
                    p.circle(star.x + Math.cos(angle) * planet.orbit, star.y - Math.sin(angle) * planet.orbit, 8);
                    planet.angle = (planet.angle + planet.speed) % 360;
                }
            }
        };

        p.mouseReleased = () => {
            if (p.mouseX >= 0 && p.mouseX <= p.width && p.mouseY >= 0 && p.mouseY <= p.height) {
                makeStar(p.mouseX, p.mouseY);
            }
        };
        p.keyPressed = () => {
            if (document.activeElement === p.canvas && (p.key === " " || p.key === "Enter")) makeStar(p.width / 2, p.height / 2);
        };
    }, "Animated colored planets orbit stars; click to add a new star system.");

    makeDemo("demo-interpolation", (p) => {
        const scale = 1;
        let current = [];
        const triangles = [];

        const shade = (vertices) => {
            const image = p.createImage(p.width / scale, p.height / scale);
            image.loadPixels();
            const [a, b, c] = vertices;
            const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
            if (Math.abs(area) < 1) return image;
            for (let y = 0; y < image.height; y += 1) {
                for (let x = 0; x < image.width; x += 1) {
                    const px = x * scale;
                    const py = y * scale;
                    const wa = ((b.x - px) * (c.y - py) - (b.y - py) * (c.x - px)) / area;
                    const wb = ((c.x - px) * (a.y - py) - (c.y - py) * (a.x - px)) / area;
                    const wc = 1 - wa - wb;
                    if (wa < 0 || wb < 0 || wc < 0) continue;
                    const index = (y * image.width + x) * 4;
                    image.pixels[index] = wa * p.red(a.color) + wb * p.red(b.color) + wc * p.red(c.color);
                    image.pixels[index + 1] = wa * p.green(a.color) + wb * p.green(b.color) + wc * p.green(c.color);
                    image.pixels[index + 2] = wa * p.blue(a.color) + wb * p.blue(b.color) + wc * p.blue(c.color);
                    image.pixels[index + 3] = 255;
                }
            }
            image.updatePixels();
            return image;
        };

        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(450, 350);
            p.colorMode(p.RGB, 255);
            p.background(0);
            p.noLoop();
        };

        p.draw = () => {
            p.background(0);
            for (const triangle of triangles) p.image(triangle.image, 0, 0, p.width, p.height);
            for (const triangle of triangles) drawVertices(triangle.vertices, false);
            drawVertices(current, true);
        };

        const drawVertices = (vertices, lines) => {
            if (!vertices.length) return;
            if (lines) {
                p.noFill();
                p.stroke(255);
                p.strokeWeight(0.5);
                p.beginShape();
                for (const vertex of vertices) p.vertex(vertex.x, vertex.y);
                p.endShape();
            }
            p.noStroke();
            for (const vertex of vertices) {
                p.fill(vertex.color);
                p.circle(vertex.x, vertex.y, 7.5);
            }
        };

        const addVertex = (x, y) => {
            current.push({ x, y, color: p.color(p.random(255), p.random(255), p.random(255)) });
            if (current.length === 3) {
                triangles.push({ vertices: current, image: shade(current) });
                current = [];
            }
            p.redraw();
        };
        p.mouseReleased = () => {
            if (p.mouseX < 0 || p.mouseX > p.width || p.mouseY < 0 || p.mouseY > p.height) return;
            addVertex(p.mouseX, p.mouseY);
        };
        p.keyPressed = () => {
            if (document.activeElement === p.canvas && (p.key === " " || p.key === "Enter")) {
                addVertex(p.random(25, p.width - 25), p.random(25, p.height - 25));
            }
        };
    }, "Click three colored vertices to create a smoothly interpolated triangle.");

    makeDemo("demo-robot", (p) => {
        let shoulder = 70;
        let elbow = -50;
        let shoulderDirection = 1;
        let elbowDirection = 1;

        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(900, 600, p.WEBGL);
            p.noStroke();
            p.shininess(50);
            p.specularMaterial(200);
        };

        p.draw = () => {
            p.background(51);
            p.ambientLight(100);
            p.pointLight(127, 127, 200, 400, -400, -100);
            p.pointLight(50, 80, 50, 400, -100, 100);
            p.camera(1000, -300, 400, 500, -300, 0, 0, 1, 0);

            p.push();
            p.translate(0, 0.5, 0);
            p.box(10000, 1, 10000);
            p.pop();

            p.push();
            p.push();
            p.translate(0, -30, 0);
            p.box(400, 60, 400);
            p.pop();
            p.translate(0, -75, 0);
            p.rotateZ(-p.radians(shoulder));
            p.sphere(40);
            p.push();
            p.translate(200, 0, 0);
            p.box(400, 30, 30);
            p.pop();
            p.translate(400, 0, 0);
            p.rotateZ(-p.radians(elbow));
            p.sphere(40);
            p.push();
            p.translate(150, 0, 0);
            p.box(300, 30, 30);
            p.pop();
            p.translate(300, 0, 0);
            p.rotateX(-p.HALF_PI);
            p.box(50, 20, 20);
            p.translate(15, 0, 0);
            p.rotateZ(-p.HALF_PI);
            for (const [x, angle] of [[-15, 3 * p.QUARTER_PI], [15, p.QUARTER_PI]]) {
                p.push();
                p.translate(x, 7.5, 0);
                p.rotateZ(angle);
                p.translate(25, 0, 0);
                p.box(50, 15, 15);
                p.pop();
            }
            p.pop();

            if (shoulder > 90) shoulderDirection = -1;
            else if (shoulder < 30) shoulderDirection = 1;
            if (elbow > 0) elbowDirection = -1;
            else if (elbow < -90) elbowDirection = 1;
            shoulder += shoulderDirection * 0.1;
            elbow += elbowDirection * 0.2;
        };
    }, "A continuously moving three-dimensional robotic arm with linked segments and a gripper.");

    makeDemo("demo-perspective", (p) => {
        const project = ([x, y, z]) => {
            const distance = z + 12;
            return [12 * x / distance, 12 * (y - 4) / distance];
        };

        const line3d = (a, b) => {
            const [ax, ay] = project(a);
            const [bx, by] = project(b);
            p.line(ax, ay, bx, by);
        };

        const drawBox = (x, y, z, w, h, d) => {
            const points = [
                [x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z],
                [x, y, z + d], [x + w, y, z + d], [x + w, y + h, z + d], [x, y + h, z + d]
            ];
            const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
            for (const [a, b] of edges) line3d(points[a], points[b]);
        };

        p.setup = () => {
            p.pixelDensity(1);
            p.createCanvas(900, 675);
            p.colorMode(p.RGB, 1);
            p.noLoop();
        };
        p.draw = () => {
            p.background(0.2);
            p.translate(p.width / 2, p.height / 2);
            p.scale(p.width / 20, -p.width / 20);
            p.strokeWeight(1 / (p.width / 20));
            p.stroke(0.3, 0.3, 0.6);
            for (let z = -4; z <= 30; z += 1) line3d([-10, 0, z], [10, 0, z]);
            for (let x = -10; x <= 10; x += 1) line3d([x, 0, -4], [x, 0, 30]);
            p.strokeWeight(2 / (p.width / 20));
            p.stroke(0.3);
            p.line(-10, 0, 10, 0);
            p.line(0, -7.5, 0, 7.5);
            p.stroke(0.1, 0.5, 0.2);
            p.line(-10, -4, 10, -4);
            p.stroke(0.9, 0.2, 0.2);
            for (const box of [
                [-7, 0, 0, 4, 3, 3], [2, 0, 6, 3, 5, 3],
                [-3, 0, 5, 4, 2, 3], [-3, 3, 5, 4, 2, 3],
                [-3, 6, 5, 4, 2, 3], [-3, 9, 5, 4, 2, 3],
                [1, 0, -2, 5, 1, 1]
            ]) drawBox(...box);
        };
    }, "A static one-point perspective grid with wireframe boxes.");
})();
