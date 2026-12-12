"""CLIP introduction: a narrated, deliberately spaced 16:9 composition.

Stage: x [-7.2, 7.2], y [-2.7, 2.4]. Titles stay above it.
The bottom 1.1 world units are reserved for optional player captions/controls.
All numerical endpoints come from prepare_clip_intro.py, not hand-written scores.
"""
import json
from pathlib import Path
import numpy as np
from manim import *

ROOT=Path(__file__).resolve().parents[3]
BUILD=ROOT/'.manim-build/clip-intro'
BG='#111820';INK='#F1F3F5';MUTED='#9EADBA';BLUE='#70B8E8';GOLD='#E8BF72';GREEN='#86CBA6';GRID='#334552'
COLORS=[BLUE,GOLD,GREEN]

def label(value,size=28,color=INK,max_width=None):
    item=Text(str(value),font='Arial',font_size=size,color=color,disable_ligatures=True)
    if max_width and item.width>max_width:item.scale_to_fit_width(max_width)
    return item

def positioned(value,point,size=28,color=INK,max_width=None):return label(value,size,color,max_width).move_to(point)

def icon(kind,color=BLUE):
    if kind=='cat':
        face=Ellipse(width=1.1,height=.85,stroke_color=color,stroke_width=3,fill_color=color,fill_opacity=.09)
        ears=VGroup(Polygon([-.48,.18,0],[-.48,.66,0],[-.12,.38,0],stroke_color=color,fill_color=BG,fill_opacity=1,stroke_width=3),Polygon([.48,.18,0],[.48,.66,0],[.12,.38,0],stroke_color=color,fill_color=BG,fill_opacity=1,stroke_width=3))
        eyes=VGroup(Dot([-.2,.04,0],radius=.035,color=color),Dot([.2,.04,0],radius=.035,color=color))
        nose=Triangle(color=color,fill_opacity=1).scale(.055).rotate(PI).move_to([0,-.13,0])
        whiskers=VGroup(*[Line([sign*.36,y,0],[sign*.77,y+.08,0],color=color,stroke_width=2) for sign in [-1,1] for y in [-.12,-.26]])
        return VGroup(ears,face,eyes,nose,whiskers)
    if kind=='sailboat':
        hull=Polygon([-.7,-.22,0],[.7,-.22,0],[.42,-.55,0],[-.4,-.55,0],stroke_color=color,fill_color=color,fill_opacity=.12,stroke_width=3)
        mast=Line([0,-.18,0],[0,.7,0],color=color,stroke_width=3)
        sail=Polygon([-.08,.65,0],[-.08,-.08,0],[-.64,-.08,0],stroke_color=color,fill_color=color,fill_opacity=.12,stroke_width=3)
        other=Polygon([.1,.43,0],[.1,-.08,0],[.58,-.08,0],stroke_color=color,fill_color=color,fill_opacity=.08,stroke_width=2)
        return VGroup(hull,mast,sail,other,Line([-.8,-.72,0],[.8,-.72,0],stroke_color=color,stroke_opacity=.4))
    trunk=Line([0,-.65,0],[0,.4,0],color=color,stroke_width=4)
    crown=VGroup(*[Circle(radius=r,stroke_color=color,stroke_width=2.6,fill_color=BG,fill_opacity=1).move_to([x,y,0]) for x,y,r in [(-.3,.05,.36),(.3,.05,.36),(0,.38,.42)]])
    return VGroup(trunk,crown,Line([-.55,-.68,0],[.55,-.68,0],stroke_color=color,stroke_opacity=.4))

def grid(values,cell=.82,center=ORIGIN,show_values=True):
    cells=VGroup();texts=VGroup()
    for i in range(3):
        for j in range(3):
            point=np.array([(j-1)*(cell+.12),(1-i)*(cell+.12),0])+center
            box=RoundedRectangle(width=cell,height=cell,corner_radius=.08,stroke_color=GRID,stroke_width=1.2,fill_color=BLUE,fill_opacity=.06).move_to(point)
            cells.add(box)
            texts.add(positioned(f'{values[i][j]:.2f}',point,size=25 if cell>.9 else 17,color=INK))
    return cells,texts

class IntroScene(Scene):
    scene_id=''
    def setup(self):
        self.camera.background_color=BG
        self.story=json.loads((BUILD/'timing.json').read_text())
        self.data=json.loads((BUILD/'numbers.json').read_text())
        self.info=next(s for s in self.story['scenes'] if s['id']==self.scene_id)
        self.audit=[]
    def title(self):
        n=next(i for i,s in enumerate(self.story['scenes']) if s['id']==self.scene_id)+1
        self.add(positioned(f'CLIP  /  {n:02d}',[-6.25,3.99,0],16,MUTED))
        self.heading=positioned(self.info['title'],[0,3.23,0],37,max_width=14)
        self.add(self.heading)
        self.add(Line([-7,2.68,0],[7,2.68,0],stroke_color=GRID,stroke_opacity=.55,stroke_width=1))
    def cue(self,index):
        target=self.info['cues'][index]['start']
        if self.time<target:self.wait(target-self.time)
    def foot(self,text):
        item=positioned(text,[0,-3.12,0],18,MUTED,max_width=14)
        self.add(item);return item
    def check(self,name,*groups):
        """Check entire logical groups against the safe frame and each other."""
        boxes=[]
        for group in groups:
            left,right,bottom,top=group.get_left()[0],group.get_right()[0],group.get_bottom()[1],group.get_top()[1]
            assert left>=-7.6 and right<=7.6 and bottom>=-3.55 and top<=2.55,(self.scene_id,name,(left,right,bottom,top))
            boxes.append([float(left),float(right),float(bottom),float(top)])
        for i,a in enumerate(boxes):
            for b in boxes[i+1:]:
                overlap=min(a[1],b[1])-max(a[0],b[0])>.02 and min(a[3],b[3])-max(a[2],b[2])>.02
                assert not overlap,(self.scene_id,name,'overlap',a,b)
        self.audit.append({'name':name,'time':self.time,'boxes':boxes})
    def finish(self):
        remain=self.info['duration']-self.time
        assert remain>.45,(self.scene_id,self.time,self.info['duration'])
        self.wait(remain-.4)
        self.play(*[FadeOut(m) for m in list(self.mobjects)],run_time=.4)
        (BUILD/(self.scene_id+'-layout.json')).write_text(json.dumps(self.audit,indent=2))

class Pairs(IntroScene):
    scene_id='pairs'
    def construct(self):
        self.title();self.cue(0)
        art=icon('cat').scale(1.25).move_to([-3.6,.1,0])
        caption=positioned('a photo of a cat',[3,.1,0],31,GOLD,max_width=5)
        bridge=DashedLine([-2.1,.1,0],[.5,.1,0],color=GRID)
        self.play(FadeIn(art,shift=UP*.15),FadeIn(caption),Create(bridge),run_time=1.5)
        self.check('opening',art,caption,bridge)
        self.cue(1)
        self.play(art.animate.scale(.65).move_to([-3.6,1.45,0]),caption.animate.move_to([3,1.45,0]),bridge.animate.shift(UP*1.35),run_time=1)
        icons=[art];captions=[caption];lines=[bridge]
        for kind,y in [('sailboat',-.05),('tree',-1.55)]:
            icons.append(icon(kind).scale(.8).move_to([-3.6,y,0]));captions.append(positioned('a photo of a '+kind,[3,y,0],31,GOLD,max_width=5));lines.append(DashedLine([-2.1,y,0],[.5,y,0],color=GRID))
        self.play(LaggedStart(*[FadeIn(VGroup(icons[i],captions[i],lines[i])) for i in [1,2]],lag_ratio=.25),run_time=1.6)
        self.check('three-pairs',*icons,*captions,*lines)
        self.cue(2)
        self.play(*[line.animate.set_color(GREEN) for line in lines],run_time=.7)
        dots=VGroup(*[Dot(line.get_start(),color=GREEN,radius=.055) for line in lines]);self.add(dots)
        self.play(*[MoveAlongPath(dot,Line(line.get_start(),line.get_end())) for dot,line in zip(dots,lines)],run_time=2)
        self.play(FadeOut(dots),run_time=.3);self.foot('Learn from the pairing. Not from a fixed list of categories.')
        self.finish()

class Encoders(IntroScene):
    scene_id='encoders'
    def construct(self):
        self.title();self.cue(0)
        image=icon('cat').scale(.7).move_to([-6,1.15,0])
        caption=positioned('a photo\nof a cat',[-6,-1.15,0],24,GOLD,max_width=2)
        boxes=[];labels=[];arrows=[];vectors=[]
        for y,color,name in [(1.15,BLUE,'Image encoder'),(-1.15,GOLD,'Text encoder')]:
            box=RoundedRectangle(width=2.7,height=1.05,corner_radius=.14,stroke_color=color,fill_color=color,fill_opacity=.07).move_to([-2.9,y,0]);lab=positioned(name,box.get_center(),25,color,max_width=2.35)
            boxes.append(box);labels.append(lab)
            arrows.extend([Arrow([-4.9,y,0],[-4.4,y,0],buff=0,color=color,stroke_width=2),Arrow([-1.35,y,0],[-.55,y,0],buff=0,color=color,stroke_width=2)])
            vector=VGroup(*[RoundedRectangle(width=.32,height=.72,corner_radius=.04,stroke_color=color,stroke_width=1.3,fill_color=color,fill_opacity=.12+.22*i).move_to([.05+i*.44,y,0]) for i in range(3)])
            vectors.append(vector)
        self.play(FadeIn(image),FadeIn(caption),LaggedStart(*[FadeIn(VGroup(b,l)) for b,l in zip(boxes,labels)],lag_ratio=.25),run_time=1.6)
        self.play(*[GrowArrow(a) for a in arrows],*[FadeIn(v) for v in vectors],run_time=1.5)
        self.check('encoders',image,caption,*[VGroup(b,l) for b,l in zip(boxes,labels)],*vectors)
        self.cue(1)
        space=Circle(radius=1.1,color=GRID,stroke_width=2).move_to([5.1,0,0])
        a=Arrow([1.3,1.15,0],[3.85,.3,0],buff=.05,color=BLUE,stroke_width=2)
        b=Arrow([1.3,-1.15,0],[3.85,-.3,0],buff=.05,color=GOLD,stroke_width=2)
        self.play(Create(space),GrowArrow(a),GrowArrow(b),run_time=1.2)
        shared=positioned('Shared space',[5.1,-1.65,0],26,max_width=3)
        self.play(FadeIn(shared),FadeIn(Dot([5.65,.35,0],color=BLUE,radius=.08)),FadeIn(Square(side_length=.16,color=GOLD).move_to([5.7,.16,0])),run_time=1)
        self.check('shared-label',space,shared)
        self.cue(2)
        self.foot('Project → normalize → compare directions')
        self.play(Indicate(vectors[0],color=BLUE),Indicate(vectors[1],color=GOLD),run_time=1.5)
        self.finish()

class SharedSpace(IntroScene):
    scene_id='space'
    def construct(self):
        self.title();self.cue(0)
        center=np.array([-2.05,-.05,0]);radius=2.15
        circle=Circle(radius=radius,color=GRID,stroke_width=1.5).move_to(center)
        axes=VGroup(Line(center+LEFT*2.55,center+RIGHT*2.55,color=GRID,stroke_width=1),Line(center+DOWN*2.55,center+UP*2.55,color=GRID,stroke_width=1))
        origin=Dot(center,radius=.035,color=MUTED)
        legend=VGroup(VGroup(Dot(radius=.08,color=BLUE),label('Images',25,BLUE)).arrange(RIGHT,buff=.2),VGroup(Square(side_length=.17,color=GOLD),label('Captions',25,GOLD)).arrange(RIGHT,buff=.2)).arrange(DOWN,aligned_edge=LEFT,buff=.35).move_to([3.6,1.5,0])
        note=positioned('Same pairing.\nA shared direction.',[3.6,-.1,0],29,max_width=4.5)
        names=positioned('cat   ·   sailboat   ·   tree',[3.6,-1.45,0],19,MUTED,max_width=4.8)
        self.play(Create(circle),Create(axes),FadeIn(origin),FadeIn(legend),run_time=1.5)
        hist=self.data['history'];initial=hist[0];dots=VGroup();squares=VGroup()
        for i in range(3):
            dots.add(Dot(center+radius*np.r_[initial['images'][i],0],radius=.085,color=BLUE))
            squares.add(Square(side_length=.18,color=GOLD,stroke_width=2.5).move_to(center+radius*np.r_[initial['texts'][i],0]))
        self.play(FadeIn(dots),FadeIn(squares),FadeIn(note),FadeIn(names),run_time=1)
        self.check('legend',VGroup(circle,axes),legend,note,names)
        self.cue(1)
        tracker=ValueTracker(0)
        def update(_):
            value=min(len(hist)-1,tracker.get_value());k=int(value);fraction=value-k;next_frame=hist[min(k+1,len(hist)-1)]
            for i in range(3):
                u=(1-fraction)*np.array(hist[k]['images'][i])+fraction*np.array(next_frame['images'][i]);v=(1-fraction)*np.array(hist[k]['texts'][i])+fraction*np.array(next_frame['texts'][i])
                dots[i].move_to(center+radius*np.r_[u,0]);squares[i].move_to(center+radius*np.r_[v,0])
        dots.add_updater(update)
        links=always_redraw(lambda:VGroup(*[Line(dots[i].get_center(),squares[i].get_center(),color=GREEN,stroke_width=1.8,stroke_opacity=.6) for i in range(3)]))
        self.add(links);self.bring_to_front(dots,squares)
        self.play(tracker.animate.set_value(80),run_time=5.5,rate_func=smooth)
        dots.remove_updater(update);self.remove(links)
        self.cue(2);self.foot('Illustrative 2D vectors · not pretrained CLIP embeddings')
        self.play(*[Flash(dot,color=GREEN,line_length=.12,flash_radius=.2) for dot in dots],run_time=1)
        self.finish()

class Similarities(IntroScene):
    scene_id='matrix'
    def construct(self):
        self.title();self.cue(0)
        cells,texts=grid(self.data['history'][-1]['similarity'],cell=1.03,center=np.array([.35,-.1,0]))
        cols=VGroup(*[positioned(name,[.35+(j-1)*1.15,1.85,0],22,GOLD,max_width=1.15) for j,name in enumerate(self.data['labels'])])
        rows=VGroup(*[positioned(name,[-2.75,-.1+(1-i)*1.15,0],22,BLUE,max_width=1.75) for i,name in enumerate(self.data['labels'])])
        top=positioned('CAPTIONS',[.35,2.28,0],16,MUTED)
        left=positioned('IMAGES',[-2.75,1.85,0],16,MUTED)
        self.play(FadeIn(cols),FadeIn(rows),FadeIn(top),FadeIn(left),LaggedStart(*[Create(c) for c in cells],lag_ratio=.07),run_time=2)
        self.check('matrix-and-labels',VGroup(cells,texts),cols,rows,top,left)
        self.cue(1);self.play(LaggedStart(*[FadeIn(t) for t in texts],lag_ratio=.09),run_time=2)
        formula=positioned('similarity = u · v',[.35,-2.3,0],28,max_width=7);self.play(FadeIn(formula),run_time=.7)
        self.cue(2)
        self.play(*[cells[i].animate.set_stroke(GREEN,width=3).set_fill(GREEN,opacity=.18) for i in [0,4,8]],*[texts[i].animate.set_color(GREEN) for i in [0,4,8]],run_time=1.2)
        self.foot('Computed from normalized toy vectors · higher similarity means closer directions')
        self.finish()

class ContrastiveLoss(IntroScene):
    scene_id='loss'
    def construct(self):
        self.title();self.cue(0)
        before,after=self.data['history'][0],self.data['history'][-1]
        cells,texts=grid(before['similarity'],cell=.62,center=np.array([-4.4,.45,0]))
        left_title=positioned('Before training',[-4.4,2.12,0],23,max_width=3.5)
        right_title=positioned('Image 1 chooses a caption',[2.35,2.12,0],23,max_width=7)
        labels=VGroup();bars=VGroup();values=VGroup();tracks=VGroup()
        for i,name in enumerate(self.data['labels']):
            y=1.15-i*1.1;p=before['probabilities'][0][i]
            labels.add(label(name,22,GREEN if i==0 else MUTED).move_to([.15,y,0]))
            tracks.add(Rectangle(width=3.8,height=.27,stroke_width=0,fill_color=GRID,fill_opacity=.55).move_to([3.15,y,0]))
            bars.add(Rectangle(width=max(.015,p*3.8),height=.27,stroke_width=0,fill_color=GREEN if i==0 else GOLD,fill_opacity=.9).move_to([1.25+max(.015,p*3.8)/2,y,0]))
            values.add(positioned(f'{p:.1%}',[5.75,y,0],23,GREEN if i==0 else MUTED))
        row_box=SurroundingRectangle(VGroup(*cells[:3]),buff=.07,color=BLUE,stroke_width=2)
        self.play(FadeIn(VGroup(cells,texts,left_title)),FadeIn(right_title),FadeIn(labels),FadeIn(tracks),Create(row_box),run_time=1.5)
        self.play(*[GrowFromEdge(bar,LEFT) for bar in bars],FadeIn(values),run_time=1)
        self.check('loss-stage',VGroup(cells,texts),left_title,right_title,labels,VGroup(bars,tracks),values)
        self.foot('Toy example · logits = 4 × cosine similarity')
        self.cue(1)
        col_box=SurroundingRectangle(VGroup(*[cells[i] for i in [0,3,6]]),buff=.07,color=GOLD,stroke_width=2)
        self.play(Transform(row_box,col_box),run_time=1)
        formula=positioned('L = (image → text loss + text → image loss) / 2',[0,-2.45,0],24,max_width=13)
        metric=VGroup(label('loss',23,MUTED),label(f"{before['loss']:.3f}",32,INK)).arrange(RIGHT,buff=.25).move_to([-4.4,-1.55,0])
        self.play(FadeIn(formula),FadeIn(metric),run_time=.8)
        self.check('loss-foot',metric,formula)
        self.cue(2)
        targets=[];newvalues=VGroup()
        for i in range(3):
            p=after['probabilities'][0][i];w=max(.015,p*3.8);y=1.15-i*1.1
            targets.append(Rectangle(width=w,height=.27,stroke_width=0,fill_color=GREEN if i==0 else GOLD,fill_opacity=.9).move_to([1.25+w/2,y,0]))
            newvalues.add(positioned(f'{p:.1%}',[5.75,y,0],23,GREEN if i==0 else MUTED))
        newcells,newtexts=grid(after['similarity'],cell=.62,center=np.array([-4.4,.45,0]))
        newmetric=VGroup(label('loss',23,MUTED),label(f"{after['loss']:.3f}",32,GREEN)).arrange(RIGHT,buff=.25).move_to([-4.4,-1.55,0])
        self.play(FadeOut(row_box),Transform(left_title,positioned('After training',[-4.4,2.12,0],23,max_width=3.5)),*[Transform(bar,target) for bar,target in zip(bars,targets)],FadeTransform(values,newvalues),FadeTransform(texts,newtexts),FadeTransform(metric,newmetric),run_time=3)
        self.play(*[cells[i].animate.set_stroke(GREEN,width=2).set_fill(GREEN,opacity=.15) for i in [0,4,8]],run_time=.6)
        self.finish()

class Inference(IntroScene):
    scene_id='inference'
    def construct(self):
        self.title();self.cue(0)
        frame=RoundedRectangle(width=2.7,height=2.7,corner_radius=.18,stroke_color=GRID,fill_color=BLUE,fill_opacity=.035).move_to([-4.8,.25,0])
        art=icon('cat').scale(1.35).move_to(frame)
        image_label=positioned('A new image',[-4.8,-1.65,0],24,BLUE)
        labels=VGroup(*[label('a photo of a '+name,23,GOLD,max_width=5).move_to([2,1.65-i*1.35,0]) for i,name in enumerate(self.data['labels'])])
        self.play(FadeIn(VGroup(frame,art,image_label)),LaggedStart(*[FadeIn(l) for l in labels],lag_ratio=.2),run_time=2)
        self.check('inference-labels',VGroup(frame,art,image_label),labels)
        self.cue(1)
        arrow=Arrow([-3.2,.25,0],[-1.25,.25,0],buff=0,color=MUTED,stroke_width=2)
        bars=VGroup();values=VGroup()
        for i,p in enumerate(self.data['inference_probabilities']):
            y=1.15-i*1.35;w=max(.025,p*4.7)
            bars.add(Rectangle(width=w,height=.2,stroke_width=0,fill_color=GREEN if i==0 else MUTED,fill_opacity=.9).move_to([-.4+w/2,y,0]))
            values.add(positioned(f'{p:.1%}',[5.1,y,0],22,GREEN if i==0 else MUTED))
        self.play(GrowArrow(arrow),*[GrowFromEdge(b,LEFT) for b in bars],FadeIn(values),run_time=1.7)
        self.check('inference-bars',*labels,*bars,*values)
        self.cue(2)
        self.foot('Illustrative scores · relative to these candidate labels')
        answer=positioned('Best match: cat',[2,-2.55,0],27,GREEN,max_width=8)
        self.play(FadeIn(answer),run_time=.8);self.finish()

class Outro(IntroScene):
    scene_id='outro'
    def construct(self):
        self.title();self.cue(0)
        art=icon('cat').scale(.9).move_to([-4.8,.7,0])
        caption=positioned('a photo of a cat',[-4.8,-.6,0],24,GOLD,max_width=3.8)
        ring=Circle(radius=.95,color=GRID).move_to([0,.4,0]);a=Arrow([0,.4,0],[.6,1.03,0],buff=0,color=BLUE,stroke_width=3);b=Arrow([0,.4,0],[.73,.98,0],buff=0,color=GOLD,stroke_width=2)
        cells,texts=grid(self.data['history'][-1]['similarity'],cell=.47,center=np.array([4.8,.4,0]))
        for i in [0,4,8]:cells[i].set_stroke(GREEN).set_fill(GREEN,opacity=.2)
        arrows=VGroup(Arrow([-2.7,.4,0],[-1.4,.4,0],color=MUTED,buff=.1),Arrow([1.4,.4,0],[3.4,.4,0],color=MUTED,buff=.1))
        labels=VGroup(*[positioned(t,[x,-1.4,0],25,max_width=4) for x,t in [(-4.8,'Paired examples'),(0,'Shared directions'),(4.8,'Compare every pair')]])
        self.play(FadeIn(VGroup(art,caption)),Create(ring),GrowArrow(a),GrowArrow(b),FadeIn(cells),FadeIn(labels),*[GrowArrow(x) for x in arrows],run_time=2)
        self.check('closing',VGroup(art,caption),VGroup(ring,a,b),cells,labels)
        self.cue(1)
        chapters=VGroup(positioned('01  Explore the two towers',[-3.4,-2.6,0],24,BLUE,max_width=6),positioned('02  Understand the loss',[3.4,-2.6,0],24,GREEN,max_width=6))
        self.play(FadeIn(chapters,shift=UP*.15),run_time=1);self.foot('FORGET CODE  ·  Read. Run. Understand.');self.finish()

class Poster(Scene):
    def construct(self):
        self.camera.background_color=BG
        title=label('CLIP',90).move_to([-4.25,1.45,0])
        deck=label('Images meet\nlanguage.',42,max_width=7).move_to([-3.4,-.2,0])
        self.add(title,deck,positioned('A visual introduction',[-3.9,-2.05,0],23,MUTED))
        ring=Circle(radius=1.7,color=GRID,stroke_width=2).move_to([3.3,.3,0])
        self.add(ring)
        for angle in [40,160,280]:
            point=ring.get_center()+1.7*np.array([np.cos(angle*DEGREES),np.sin(angle*DEGREES),0])
            self.add(Line(ring.get_center(),point,color=BLUE,stroke_width=2),Dot(point,color=BLUE,radius=.09),Square(side_length=.2,color=GOLD,stroke_width=3).move_to(point+RIGHT*.18+UP*.12))
        self.add(positioned('pixels  →  vectors  ←  words',[3.3,-2.05,0],23,GOLD,max_width=6))
