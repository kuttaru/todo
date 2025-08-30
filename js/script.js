(function($){
	$(document).ready(function(){
    	$('.modal').modal();
    	$('textarea').characterCounter();
    	$('.fixed-action-btn').floatingActionButton();
 	});
	class GridList{
  	constructor(){
  		this.undo = [];
  		this.edit = '';
  		this.clear_all = false;
  		this.connect_firebase();
  		this.list_view();
  		this.listners();
  	}
  	connect_firebase = () => {
	    var config = {
	      apiKey: "AIzaSyBcjhxPYkNXs3WeyI9RgJBN99yNUtHC36c",
	      authDomain: "todo-ae46e.firebaseapp.com",
	      databaseURL: "https://todo-ae46e.firebaseio.com",
	      storageBucket: "gs://todo-ae46e.appspot.com"
	    };
	    firebase.initializeApp(config);
	    this.database = firebase.database();
	  }
	  get_todo = () => {
	  	return new Promise((resolve, reject) => {
	      this.database.ref('todo').on('value', (snapshot)=>{
	        var todo = [];
	        var value = snapshot.val();
	        for (var key in value) {
	          todo.push(value[key]);
	        }
	        resolve(todo);
	      });
	    });
	  }
	  update_data = (id = '', data = []) => {
	    this.database.ref('todo/'+id).set(data);
	  }
	  remove_data = (id = '') => {
	    this.database.ref('todo/'+id).remove();
	  }
  	add_new_item = (add_new = '', checked = '') => {
  		add_new = add_new ? add_new : $("input#add_new").val();
	  	$("input#add_new").val('');
	  	if(add_new){
	  		var check_html = '<p class="item">\
	  				<label><input type="checkbox" '+checked+' name="check_item[]" data-title="'+add_new+'" /><span>'+add_new+'</span></label>\
	  				<span class="close"><i class="material-icons">close</i></span>\
	  			</p>';
	  		$(".check-list .item-list").append(check_html);  			
	  	}
  	}
  	list_view = async () => {
  		var cards = await this.get_todo();
			$("div.list-wrapper").empty();
			cards.forEach(function(element, index){
				var id = element.id;
				var html_template = "";
				html_template += '<div class="card prj-item '+(element.completed ? "completed" : "")+'">\
				<span class="edit" data-id="'+id+'"><i class="material-icons">edit</i></span>\
				<span class="remove" data-id="'+id+'"><i class="material-icons">close</i></span>';
				html_template += '<h3 class="title">'+element.title+'</h3>';			
				html_template += '<div class="note">'+element.note+'</div><div class="check-items">';
				if(element.check_item){
					element.check_item.forEach(function(sub, sub_index){
						var checked = '';
						if(sub.status){
							checked = 'checked';
						}
						html_template += '<p class="check">\
		  				<label><input type="checkbox" '+checked+' name="in_check[]" data-parent="'+id+'" data-id="'+sub_index+'" data-title="'+sub.title+'" /><span>'+sub.title+'</span></label>\
		  			</p>';
					});
				}
				html_template += '</div></div>';
				$("div.list-wrapper").append(html_template);
			});
  	}
  	check_click = async (el) => {
			const snapshot     = await this.database.ref('todo/'+el.data('parent')).once('value');
			const current_item = snapshot.val();
			current_item['check_item'][el.data('id')]['status'] = el.is(":checked");
			var inc     = 0;
			var checked = 0;
			if(current_item.check_item && current_item.check_item.length){
				current_item.check_item.forEach(function(element, index){
					if(element.status){
						checked++;
					}
					inc++
				});
			}
			current_item['completed'] = false;
			if(checked === inc){
				current_item['completed'] = true;
				el.parents(".card.prj-item").addClass('completed');
			}
			else{
				el.parents(".card.prj-item").removeClass('completed');
			}
			await this.update_data(current_item.id, current_item);
  	}
  	edit_list = async (el) => {
			var self       = this;
			self.reset_form();
			self.edit      = el.data('id');
			const snapshot = await this.database.ref('todo/'+self.edit).once('value');
			const data     = snapshot.val();
  		$("form#edit_form input#title").val(data.title);
	  	$("form#edit_form #note").val(data.note);
	  	$("#editpopup label").addClass("active");
	  	if(data.check_item && data.check_item.length){
	  		data.check_item.forEach(function(element, index){
  				self.add_new_item(element.title, (element.status ? "checked" : ""));
	  		});
	  	}
	  	$("#editpopup").modal("open");
  	}
  	submit_form = async () =>{
  		var form_data = {
	  		'title' : $("form#edit_form input#title").val(),
	  		'note' : $("form#edit_form #note").val(),
	  		'check_item' : [],
	  		'completed' : false
	  	};
			var check_item = [];
			var inc        = 0;
			var checked    = 0;
	  	$('input[name="check_item[]"]').each(function(index, element){
	  		check_item[index] = {
	  			"title" : $(this).data("title"),
	  			"status" : $(this).is(":checked")
	  		};
	  		if($(this).is(":checked")){
	  			checked++;
	  		}
	  		inc++;
			});
			form_data['completed']  = (inc === checked ? true : false);
			form_data['check_item'] = check_item;
			var id                  = new Date().getTime();
			if(this.edit !== ''){
				id = this.edit;
			}
			form_data['id']         = id;
			this.update_data(id, form_data);
			this.reset_form();
			$("#editpopup").modal();
			this.list_view();
  	}
  	reset_form = () => {
  		$("form#edit_form input#title").val('');
			$("form#edit_form #note").val('');
			$("input#add_new").val('');
			$(".item-list").empty('');
  	}
  	listners = async () => {
  		var self = this;
  		$(document).on("click", "#editpopup a.add", function(){
  			self.add_new_item();
  		});
  		$(document).on("click", "a.clear-all", async function(){
  			self.undo = await self.get_todo();
  			await self.remove_data();
  			self.clear_all = true;
  			self.list_view();
		  	var toastHTML = '<span>Todo successfully removed. </span><button class="btn-flat undo toast-action">Undo</button>';
  			M.toast({html: toastHTML});
  		});
  		$(document).on("click", "span.close", function(){
		   	$(this).parents(".item").remove();
			});
			$(document).on("click", ".list-wrapper span.remove", async function(){
				const snapshot = await self.database.ref('todo/'+$(this).data('id')).once('value');
				self.undo      = snapshot.val();
				await self.remove_data($(this).data('id'));
				self.list_view();
		  	var toastHTML = '<span>Todo successfully removed. </span><button class="btn-flat undo toast-action">Undo</button>';
  			M.toast({html: toastHTML});
			});
			$(document).on("click", ".list-wrapper span.edit", function(){
			  	self.edit_list($(this));
			});
			$(document).on("change", 'input[name="in_check[]"]', function(){
			  	self.check_click($(this));
			});
			$("form#edit_form").submit(function(){
			  	self.submit_form($(this));
			});
			$(document).on("click", "button.undo", function(){
			  	M.Toast.dismissAll();
			  	var id = '';
			  	if(self.clear_all){
			  		var data = [];
			  		self.undo.forEach(function(element, index){
			  			data[element.id] = element;
			  		});
						self.clear_all = false;
			  	}
			  	else{
						id   = self.undo.id;
						data = self.undo;
			  	}
			  	self.update_data(id, data);
			  	self.list_view();
			});
			$(document).on('keyup', "input#add_new", function (e) {
			  	if(e.keyCode === 13 && $(this).val() != '' ){
			  		self.add_new_item();
			  	}
			});
			$(document).on("click", "a.add-new", function(){
			  self.edit = '';
			  self.reset_form();
			});
			
  	}
	}
  new GridList();
})(jQuery);